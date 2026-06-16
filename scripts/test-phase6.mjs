#!/usr/bin/env node
/** Phase 6 — Analytics + White Label + Helpdesk + API Management + Security */
const API = (process.argv[2] ?? "http://localhost:4000/api/v1").replace(
  /\/$/,
  "",
);

let passed = 0;
let failed = 0;

async function test(name, fn) {
  try {
    await fn();
    console.log(`✓ ${name}`);
    passed++;
  } catch (e) {
    console.error(`✗ ${name}`);
    console.error(`  ${e.message}`);
    failed++;
  }
}

async function json(method, path, body, token, headers = {}) {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${res.status} ${JSON.stringify(data)}`);
  return data;
}

const slug = `phase6-${Date.now()}`;
const email = `admin@${slug}.test`;
const password = "TestPass123!";

console.log(`\nERPFlow Phase 6 Tests → ${API}\n`);

await test("Register tenant with Phase 6 modules + API access", async () => {
  const d = await json("POST", "/auth/register", {
    companyName: "Phase6 Co",
    slug,
    email,
    password,
    firstName: "Phase",
    lastName: "Six",
    planCode: "trial",
  });
  global.token = d.accessToken;
  const mods = d.tenant.modules ?? [];
  for (const m of ["REPORTS", "HELPDESK", "API"]) {
    if (!mods.includes(m)) throw new Error(`Missing ${m}`);
  }
  const sub = await json("GET", "/subscription/me", null, global.token);
  if (!sub.plan?.apiAccess) throw new Error("API access not enabled");
});

// ── ANALYTICS ──
await test("KPIs + dashboard builder", async () => {
  const kpis = await json("GET", "/analytics/kpis", null, global.token);
  if (typeof kpis.totalLeads !== "number") throw new Error("bad kpis");
  const dash = await json(
    "POST",
    "/analytics/dashboards",
    {
      name: "Executive",
      widgets: [
        { type: "kpi", metric: "revenueToday", x: 0, y: 0 },
        { type: "chart", metric: "ordersToday", x: 1, y: 0 },
      ],
      layout: [{ i: "kpi-1", x: 0, y: 0, w: 4, h: 2 }],
    },
    global.token,
  );
  if (!dash.id) throw new Error("dashboard not created");
});

await test("Report builder + CSV export + schedule", async () => {
  const report = await json(
    "POST",
    "/analytics/reports",
    { name: "Lead Report", reportType: "leads", format: "CSV" },
    global.token,
  );
  const run = await json(
    "POST",
    `/analytics/reports/${report.id}/run`,
    {},
    global.token,
  );
  if (run.run.status !== "COMPLETED") throw new Error("run failed");
  if (!run.export) throw new Error("missing export");
  const sched = await json(
    "POST",
    `/analytics/reports/${report.id}/schedule`,
    { cron: "0 9 * * 1", recipients: ["admin@test.com"] },
    global.token,
  );
  if (!sched.id) throw new Error("schedule failed");
});

// ── WHITE LABEL ──
await test("Branding + email template + custom domain", async () => {
  await json(
    "PATCH",
    "/branding",
    {
      brandName: "Phase6 Corp",
      primaryColor: "#1d4ed8",
      loginBackgroundUrl: "https://cdn.example.com/bg.png",
    },
    global.token,
  );
  await json(
    "POST",
    "/branding/email-templates",
    {
      key: "welcome",
      subject: "Welcome to {{brandName}}",
      body: "Hello {{name}}",
    },
    global.token,
  );
  const domain = await json(
    "POST",
    "/branding/domains",
    { domain: `app.${slug}.com` },
    global.token,
  );
  const verified = await json(
    "PATCH",
    `/branding/domains/${domain.id}/verify`,
    {},
    global.token,
  );
  if (verified.status !== "ACTIVE") throw new Error("domain not verified");
});

// ── HELPDESK ──
await test("Helpdesk ticket + reply + resolve", async () => {
  const ticket = await json(
    "POST",
    "/helpdesk/tickets",
    {
      subject: "Login issue",
      description: "Cannot reset password",
      type: "EXTERNAL",
      requesterEmail: "user@test.com",
    },
    global.token,
  );
  await json(
    "POST",
    `/helpdesk/tickets/${ticket.id}/replies`,
    { body: "We are looking into this." },
    global.token,
  );
  const resolved = await json(
    "PATCH",
    `/helpdesk/tickets/${ticket.id}/resolve`,
    {},
    global.token,
  );
  if (resolved.status !== "RESOLVED") throw new Error("not resolved");
});

// ── API MANAGEMENT ──
await test("API key create + validate + usage", async () => {
  const key = await json(
    "POST",
    "/api-mgmt/keys",
    { name: "Integration", scopes: ["read"], rateLimitPerMin: 100 },
    global.token,
  );
  if (!key.plainKey?.startsWith("erp_live_")) throw new Error("bad key");
  const valid = await json("POST", "/api-mgmt/validate-key", {}, global.token, {
    "X-API-Key": key.plainKey,
  });
  if (!valid.valid) throw new Error("key invalid");
  const usage = await json("GET", "/api-mgmt/usage", null, global.token);
  if (!usage.last24h) throw new Error("no usage stats");
});

await test("Webhook register + test delivery", async () => {
  const hook = await json(
    "POST",
    "/api-mgmt/webhooks",
    { url: "mock://phase6-webhook", events: ["order.created", "invoice.paid"] },
    global.token,
  );
  const delivery = await json(
    "POST",
    `/api-mgmt/webhooks/${hook.id}/test`,
    {},
    global.token,
  );
  if (delivery.status !== "DELIVERED") throw new Error("webhook not delivered");
});

await test("API key rotation", async () => {
  const keys = await json("GET", "/api-mgmt/keys", null, global.token);
  const active = keys.find((k) => k.isActive);
  const rotated = await json(
    "POST",
    `/api-mgmt/keys/${active.id}/rotate`,
    {},
    global.token,
  );
  if (!rotated.plainKey) throw new Error("rotation failed");
});

// ── SDK ──
await test("SDK client login + KPI fetch", async () => {
  const { createClient } = await import("../packages/sdk/dist/index.js");
  const client = createClient({ baseUrl: API, tenantSlug: slug });
  const auth = await client.login(email, password);
  client.setAccessToken(auth.accessToken);
  const kpis = await client.getKpis();
  if (typeof kpis.totalLeads !== "number") throw new Error("sdk kpis failed");
});

// ── SECURITY: cross-tenant isolation ──
await test("Cross-tenant data leak prevention", async () => {
  const slugB = `phase6b-${Date.now()}`;
  const regB = await json("POST", "/auth/register", {
    companyName: "Tenant B",
    slug: slugB,
    email: `b@${slugB}.test`,
    password,
    firstName: "B",
    lastName: "User",
    planCode: "trial",
  });
  const ticket = await json(
    "POST",
    "/helpdesk/tickets",
    { subject: "Secret A", type: "INTERNAL" },
    global.token,
  );
  let blocked = false;
  try {
    await json(
      "PATCH",
      `/helpdesk/tickets/${ticket.id}/resolve`,
      {},
      regB.accessToken,
    );
  } catch {
    blocked = true;
  }
  if (!blocked) throw new Error("tenant B resolved tenant A ticket!");
});

await test("Swagger docs reachable", async () => {
  const base = API.replace("/api/v1", "");
  const res = await fetch(`${base}/api/docs-json`);
  if (!res.ok) throw new Error("swagger not available");
  const doc = await res.json();
  if (!doc.paths?.["/api/v1/analytics/kpis"]) {
    throw new Error("analytics not in swagger");
  }
});

console.log(`\n${passed} passed, ${failed} failed\n`);
process.exit(failed > 0 ? 1 : 0);
