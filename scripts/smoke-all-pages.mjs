#!/usr/bin/env node
/** Smoke test: login as karandigitallabs + hit every web page API + create sample data */
const API = (process.argv[2] ?? "http://localhost:4000/api/v1").replace(
  /\/$/,
  "",
);
const SLUG = "karandigitallabs";
const EMAIL = "karan171220@gmail.com";
const PASS = "Karan@1234";

let passed = 0;
let failed = 0;
const failures = [];

async function test(page, name, fn) {
  try {
    await fn();
    console.log(`✓ ${page} — ${name}`);
    passed++;
  } catch (e) {
    console.error(`✗ ${page} — ${name}`);
    console.error(`  ${e.message}`);
    failures.push({ page, name, error: e.message });
    failed++;
  }
}

async function json(method, path, body, token) {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      "X-Tenant-Slug": SLUG,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${res.status} ${JSON.stringify(data)}`);
  return data;
}

console.log(`\nERPFlow All Pages Smoke Test → ${API}\nTenant: ${SLUG}\n`);

let token = "";
await test("Auth", "Login", async () => {
  const d = await json("POST", "/auth/login", {
    email: EMAIL,
    password: PASS,
    tenantSlug: SLUG,
  });
  if (!d.accessToken) throw new Error("no token");
  token = d.accessToken;
});

const ts = Date.now();

await test("Dashboard", "GET modules via subscription", async () => {
  const s = await json("GET", "/subscription/me", null, token);
  if (!s.plan) throw new Error("no subscription");
});

await test("CRM", "Dashboard + create lead", async () => {
  await json("GET", "/crm/dashboard", null, token);
  await json(
    "POST",
    "/crm/leads",
    {
      firstName: "Demo",
      lastName: "Lead",
      email: `demo-${ts}@test.com`,
      source: "WEB",
      company: "Demo Co",
    },
    token,
  );
  await json("GET", "/crm/leads", null, token);
});

await test("CRM Pipeline", "Board + analytics", async () => {
  await json("GET", "/crm/pipeline/board", null, token);
  await json("GET", "/crm/pipeline/analytics", null, token);
});

await test("Sales", "Reports + orders + invoices", async () => {
  await json("GET", "/sales/reports", null, token);
  await json("GET", "/sales/orders", null, token);
  await json("GET", "/sales/invoices", null, token);
});

await test(
  "Sales Quotations",
  "List + create customer + quotation",
  async () => {
    const cust = await json(
      "POST",
      "/sales/customers",
      { name: `Customer ${ts}`, email: `cust-${ts}@test.com` },
      token,
    );
    const prod = await json(
      "POST",
      "/inventory/products",
      {
        sku: `SKU-${ts}`,
        name: "Demo Product",
        unitPrice: 999,
        barcode: `BC${ts}`,
      },
      token,
    );
    await json("GET", "/sales/quotations", null, token);
    await json(
      "POST",
      "/sales/quotations",
      {
        customerId: cust.id,
        items: [{ productId: prod.id, quantity: 2, unitPrice: 999 }],
      },
      token,
    );
  },
);

await test("Inventory", "Dashboard + product + barcode lookup", async () => {
  await json("GET", "/inventory/dashboard", null, token);
  await json("GET", "/inventory/products", null, token);
  await json("GET", "/inventory/stock", null, token);
  await json("GET", `/inventory/barcode/BC${ts}`, null, token);
});

await test("Purchase", "Dashboard + vendor", async () => {
  await json("GET", "/purchase/dashboard", null, token);
  await json(
    "POST",
    "/purchase/vendors",
    { name: `Vendor ${ts}`, code: `V${ts}`, email: "v@test.com" },
    token,
  );
  await json("GET", "/purchase/vendors", null, token);
  await json("GET", "/purchase/orders", null, token);
});

await test("Accounts", "Trial balance + reports + AR/AP", async () => {
  await json("GET", "/accounts/trial-balance", null, token);
  await json("GET", "/accounts/reports", null, token);
  await json("GET", "/accounts/ar-ap", null, token);
});

await test("HRMS", "Dashboard + employee", async () => {
  await json("GET", "/hrms/dashboard", null, token);
  await json(
    "POST",
    "/hrms/employees",
    {
      firstName: "Demo",
      lastName: "Staff",
      email: `emp-${ts}@test.com`,
      employeeCode: `E${ts}`,
      department: "Ops",
      designation: "Executive",
      joinDate: new Date().toISOString(),
    },
    token,
  );
  await json("GET", "/hrms/employees", null, token);
  await json("GET", "/hrms/attendance", null, token);
});

await test("Service", "Dashboard + ticket", async () => {
  await json("GET", "/service/dashboard", null, token);
  await json(
    "POST",
    "/service/tickets",
    {
      subject: `Ticket ${ts}`,
      description: "Demo service ticket",
      priority: "MEDIUM",
    },
    token,
  );
  await json("GET", "/service/tickets", null, token);
});

await test("Manufacturing", "Dashboard + BOM list", async () => {
  await json("GET", "/manufacturing/dashboard", null, token);
  await json("GET", "/manufacturing/boms", null, token);
  await json("GET", "/manufacturing/orders", null, token);
});

await test("Projects", "Dashboard + projects + assets", async () => {
  await json("GET", "/projects/dashboard", null, token);
  await json("GET", "/projects", null, token);
  await json("GET", "/projects/assets", null, token);
});

await test("Documents", "List + upload", async () => {
  await json("GET", "/documents", null, token);
  await json("GET", "/documents/expiry-alerts", null, token);
  await json("POST", "/documents/upload", { title: `Doc ${ts}` }, token);
});

await test("Workflow", "Inbox + notifications + definitions", async () => {
  await json("GET", "/workflow/inbox", null, token);
  await json("GET", "/workflow/notifications", null, token);
  await json("GET", "/workflow/definitions", null, token);
});

await test("Analytics", "KPIs + report", async () => {
  await json("GET", "/analytics/kpis", null, token);
  await json("GET", "/analytics/reports", null, token);
  await json(
    "POST",
    "/analytics/reports",
    { name: `Report ${ts}`, reportType: "SALES_SUMMARY", format: "JSON" },
    token,
  );
});

await test("Helpdesk", "Dashboard + ticket", async () => {
  await json("GET", "/helpdesk/dashboard", null, token);
  await json(
    "POST",
    "/helpdesk/tickets",
    {
      subject: `Help ${ts}`,
      description: "Demo helpdesk ticket",
      priority: "LOW",
    },
    token,
  );
  await json("GET", "/helpdesk/tickets", null, token);
});

await test("Settings Users", "List users", async () => {
  await json("GET", "/users", null, token);
});

await test("Settings Roles", "List roles + permissions", async () => {
  await json("GET", "/roles", null, token);
  await json("GET", "/roles/permissions", null, token);
});

await test("Settings Branches", "List branches", async () => {
  await json("GET", "/branches", null, token);
});

await test("Settings Billing", "Subscription + plans", async () => {
  await json("GET", "/subscription/me", null, token);
  await json("GET", "/subscription/plans", null, token);
});

await test("Settings Branding", "Get + patch branding", async () => {
  await json("GET", "/branding", null, token);
  await json("PATCH", "/branding", { brandName: "Karan Digital Labs" }, token);
});

await test("Settings API", "Keys + webhooks + usage", async () => {
  await json("GET", "/api-mgmt/usage", null, token);
  await json("GET", "/api-mgmt/keys", null, token);
  await json("GET", "/api-mgmt/webhooks", null, token);
});

await test("Onboarding", "Status", async () => {
  await json("GET", "/onboarding", null, token);
});

console.log(`\n${passed} passed, ${failed} failed\n`);
if (failed) {
  console.log("Failures:");
  for (const f of failures)
    console.log(`  - ${f.page}: ${f.name} → ${f.error}`);
  process.exit(1);
}
