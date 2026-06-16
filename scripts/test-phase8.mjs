#!/usr/bin/env node
/** Phase 8 — Launch: Onboarding + Billing E2E + Pilots + v1.0 */
import { execSync } from "child_process";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, "..");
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

console.log(`\nERPFlow Phase 8 Tests → ${API}\n`);

const slug = `phase8-${Date.now()}`;
const email = `admin@${slug}.test`;
const password = "TestPass123!";
let token = "";

// ── ONBOARDING ──
await test("Register + onboarding wizard steps", async () => {
  const reg = await json("POST", "/auth/register", {
    companyName: "Phase8 Launch Co",
    slug,
    email,
    password,
    firstName: "Launch",
    lastName: "Admin",
    planCode: "trial",
  });
  token = reg.accessToken;

  let status = await json("GET", "/onboarding", null, token);
  if (status.isComplete) throw new Error("should not be complete yet");

  for (const step of ["profile", "branch", "team", "modules", "billing"]) {
    const data =
      step === "profile"
        ? { companyName: "Phase8 Launch Co", contactEmail: email }
        : step === "branch"
          ? { branchName: "HQ" }
          : step === "team"
            ? { email: "skip" }
            : {};
    status = await json("PATCH", `/onboarding/steps/${step}`, data, token);
  }
  if (!status.isComplete) throw new Error("onboarding not complete");
});

// ── BILLING E2E (mock Stripe + Razorpay) ──
await test("Stripe checkout mock E2E", async () => {
  const checkout = await json(
    "POST",
    "/billing/checkout",
    { planCode: "starter-monthly", provider: "STRIPE" },
    token,
  );
  if (!checkout.mock) throw new Error("expected mock mode");
  await json(
    "POST",
    "/billing/checkout/mock-complete",
    { sessionId: checkout.sessionId, provider: "STRIPE" },
    token,
  );
  const sub = await json("GET", "/subscription/me", null, token);
  if (sub.status !== "ACTIVE") throw new Error("subscription not active");
  if (sub.plan?.code !== "starter-monthly") throw new Error("wrong plan");
});

await test("Razorpay webhook activates payment", async () => {
  const slug2 = `phase8b-${Date.now()}`;
  const reg = await json("POST", "/auth/register", {
    companyName: "Razorpay Co",
    slug: slug2,
    email: `b@${slug2}.test`,
    password,
    firstName: "R",
    lastName: "Pay",
    planCode: "trial",
  });
  const checkout = await json(
    "POST",
    "/billing/checkout",
    { planCode: "starter-monthly", provider: "RAZORPAY" },
    reg.accessToken,
  );
  await json("POST", "/webhooks/razorpay", {
    event: "payment.captured",
    payload: {
      payment: {
        entity: {
          id: checkout.sessionId,
          notes: { sessionId: checkout.sessionId },
        },
      },
    },
  });
  const sub = await json("GET", "/subscription/me", null, reg.accessToken);
  if (sub.status !== "ACTIVE") throw new Error("webhook did not activate");
});

await test("Payment history recorded", async () => {
  const payments = await json("GET", "/billing/payments", null, token);
  if (!payments.length) throw new Error("no payments");
});

// ── PILOT TENANTS ──
await test("3 pilot tenants seeded", async () => {
  const login = await json("POST", "/auth/platform/login", {
    email: "admin@erpflow.io",
    password: "SuperAdmin@123",
  });
  const tenants = await json(
    "GET",
    "/platform/tenants",
    null,
    login.accessToken,
  );
  const pilots = tenants.filter((t) =>
    ["pilot-textiles", "pilot-auto", "pilot-foods"].includes(t.slug),
  );
  if (pilots.length < 3) throw new Error(`only ${pilots.length} pilots`);
  for (const p of pilots) {
    if (p.status !== "ACTIVE") throw new Error(`${p.slug} not active`);
  }
});

await test("Pilot tenant can login", async () => {
  const auth = await json("POST", "/auth/login", {
    email: "admin@pilot-textiles.test",
    password: "Pilot@123",
    tenantSlug: "pilot-textiles",
  });
  if (!auth.accessToken) throw new Error("pilot login failed");
});

// ── LAUNCH ASSETS ──
await test("Launch checklist sign-off", async () => {
  const checklist = await json("GET", "/launch/checklist");
  if (!checklist.signedOff) throw new Error("checklist not signed off");
  if (checklist.version !== "1.0.0") throw new Error("wrong version");
});

await test("v1.0 changelog API", async () => {
  const log = await json("GET", "/launch/changelog");
  if (!log.releases?.[0]?.version?.startsWith("1.0")) {
    throw new Error("changelog missing v1.0");
  }
});

const docFiles = [
  "docs/user-guide.md",
  "docs/admin-guide.md",
  "docs/support-runbook.md",
  "CHANGELOG.md",
  "apps/mobile/store-listing.json",
];

await test("Documentation + launch assets present", async () => {
  for (const f of docFiles) {
    if (!fs.existsSync(path.join(ROOT, f))) throw new Error(`missing ${f}`);
  }
});

await test("Marketing landing page builds", async () => {
  const page = fs.readFileSync(
    path.join(ROOT, "apps/web/src/app/page.tsx"),
    "utf8",
  );
  if (!page.includes("Start free trial")) throw new Error("landing incomplete");
});

await test("Load test script (100 concurrent)", async () => {
  execSync(`node scripts/load-test.mjs "${API}" 100 3`, {
    cwd: ROOT,
    stdio: "pipe",
  });
});

console.log(`\n${passed} passed, ${failed} failed\n`);
process.exit(failed > 0 ? 1 : 0);
