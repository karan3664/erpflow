#!/usr/bin/env node
/**
 * Phase 1 local integration test — ERPFlow SaaS
 * Usage: node scripts/test-phase1.mjs [apiBase]
 */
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

async function json(method, path, body, token) {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${res.status} ${JSON.stringify(data)}`);
  return data;
}

const slug = `phase1-${Date.now()}`;
const email = `admin@${slug}.test`;
const password = "TestPass123!";

console.log(`\nERPFlow Phase 1 Tests → ${API}\n`);

await test("Health check", async () => {
  const d = await json("GET", "/health");
  if (d.status !== "ok") throw new Error("health not ok");
});

await test("List plans", async () => {
  const plans = await json("GET", "/auth/plans");
  if (!Array.isArray(plans) || !plans.length) throw new Error("no plans");
});

await test("Platform login", async () => {
  const d = await json("POST", "/auth/platform/login", {
    email: "admin@erpflow.io",
    password: "SuperAdmin@123",
  });
  if (!d.accessToken) throw new Error("no token");
  global.platformToken = d.accessToken;
});

await test("Platform dashboard", async () => {
  const d = await json(
    "GET",
    "/platform/dashboard",
    null,
    global.platformToken,
  );
  if (typeof d.totalTenants !== "number") throw new Error("bad dashboard");
});

await test("Register tenant", async () => {
  const d = await json("POST", "/auth/register", {
    companyName: "Phase1 Test Co",
    slug,
    email,
    password,
    firstName: "Test",
    lastName: "Admin",
    planCode: "trial",
  });
  if (!d.accessToken) throw new Error("no token");
  global.tenantToken = d.accessToken;
  global.refreshToken = d.refreshToken;
});

await test("Tenant login", async () => {
  const d = await json("POST", "/auth/login", {
    email,
    password,
    tenantSlug: slug,
  });
  if (!d.accessToken) throw new Error("no token");
  global.tenantToken = d.accessToken;
});

await test("GET /users/me", async () => {
  const d = await json("GET", "/users/me", null, global.tenantToken);
  if (d.email !== email) throw new Error("wrong user");
});

await test("GET /subscription/me", async () => {
  const d = await json("GET", "/subscription/me", null, global.tenantToken);
  if (!d.status) throw new Error("no subscription");
});

await test("GET /branches (head office seeded)", async () => {
  const d = await json("GET", "/branches", null, global.tenantToken);
  if (!Array.isArray(d) || d.length < 1) throw new Error("expected HQ branch");
  if (!d[0].isHeadOffice) throw new Error("head office missing");
});

await test("Branch limit enforced", async () => {
  try {
    await json(
      "POST",
      "/branches",
      { name: "Mumbai Office", code: "MUM", city: "Mumbai" },
      global.tenantToken,
    );
    throw new Error("should have been blocked");
  } catch (e) {
    if (!String(e.message).includes("403")) throw e;
  }
});

await test("GET /users", async () => {
  const d = await json("GET", "/users", null, global.tenantToken);
  if (!Array.isArray(d) || d.length < 1) throw new Error("no users");
});

await test("Password reset OTP flow", async () => {
  const req = await json("POST", "/auth/forgot-password", {
    email,
    tenantSlug: slug,
  });
  const code = req.devCode;
  if (!code) throw new Error("devCode missing (set NODE_ENV=development)");
  await json("POST", "/auth/reset-password", {
    email,
    tenantSlug: slug,
    code,
    newPassword: "NewPass123!",
  });
  const login = await json("POST", "/auth/login", {
    email,
    password: "NewPass123!",
    tenantSlug: slug,
  });
  if (!login.accessToken) throw new Error("login after reset failed");
  global.tenantToken = login.accessToken;
  global.refreshToken = login.refreshToken;
});

await test("OTP login flow", async () => {
  const req = await json("POST", "/auth/otp/request", {
    email,
    tenantSlug: slug,
  });
  const code = req.devCode;
  if (!code) throw new Error("devCode missing");
  const d = await json("POST", "/auth/otp/verify", {
    email,
    tenantSlug: slug,
    code,
  });
  if (!d.accessToken) throw new Error("otp login failed");
  global.refreshToken = d.refreshToken;
});

await test("Token refresh", async () => {
  const d = await json("POST", "/auth/refresh", {
    refreshToken: global.refreshToken,
  });
  if (!d.accessToken) throw new Error("refresh failed");
});

await test("Platform lists tenants", async () => {
  const tenants = await json(
    "GET",
    "/platform/tenants",
    null,
    global.platformToken,
  );
  if (!tenants.some((t) => t.slug === slug))
    throw new Error("tenant not in list");
});

console.log(`\n${passed} passed, ${failed} failed\n`);
process.exit(failed > 0 ? 1 : 0);
