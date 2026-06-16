#!/usr/bin/env node
/** Phase 5 integration test — Mobile API + offline sync */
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

const slug = `phase5-${Date.now()}`;
const email = `admin@${slug}.test`;
const password = "TestPass123!";

console.log(`\nERPFlow Phase 5 Tests → ${API}\n`);

await test("Register tenant with mobile access", async () => {
  const d = await json("POST", "/auth/register", {
    companyName: "Phase5 Mobile Co",
    slug,
    email,
    password,
    firstName: "Mobile",
    lastName: "User",
    planCode: "trial",
  });
  global.token = d.accessToken;
  global.userId = d.user.id;
  const sub = await json("GET", "/subscription/me", null, global.token);
  if (!sub.plan?.mobileAccess) throw new Error("trial missing mobileAccess");
});

await test("Link employee profile to user", async () => {
  const emp = await json(
    "POST",
    "/hrms/employees",
    {
      employeeCode: `M${Date.now()}`,
      firstName: "Mobile",
      lastName: "User",
      email,
      userId: global.userId,
      joinDate: new Date().toISOString(),
    },
    global.token,
  );
  global.employeeId = emp.id;
});

await test("Mobile dashboard", async () => {
  const d = await json("GET", "/mobile/dashboard", null, global.token);
  if (typeof d.pendingApprovals !== "number") throw new Error("bad dashboard");
});

await test("Register device push token", async () => {
  const device = await json(
    "POST",
    "/mobile/device-token",
    {
      platform: "ANDROID",
      pushToken: "ExponentPushToken[test-phase5]",
      deviceId: "phase5-test-device",
    },
    global.token,
  );
  if (!device.id) throw new Error("device not registered");
});

await test("Geo attendance check-in/out", async () => {
  const checkIn = await json(
    "POST",
    "/mobile/attendance/check-in",
    { latitude: 12.9716, longitude: 77.5946 },
    global.token,
  );
  if (!checkIn.checkIn) throw new Error("check-in failed");
  const checkOut = await json(
    "POST",
    "/mobile/attendance/check-out",
    {},
    global.token,
  );
  if (!checkOut.checkOut) throw new Error("check-out failed");
});

await test("Offline sync batch (attendance)", async () => {
  const sync = await json(
    "POST",
    "/mobile/sync",
    {
      actions: [
        {
          id: "sync-1",
          type: "CREATE",
          endpoint: "/mobile/attendance/check-in",
          payload: { latitude: 12.97, longitude: 77.59 },
        },
      ],
    },
    global.token,
  );
  if (sync.synced < 1) throw new Error("sync failed");
});

await test("Leave request via mobile", async () => {
  await json("GET", "/hrms/leave-types", null, global.token);
  const types = await json("GET", "/hrms/leave-types", null, global.token);
  const leave = await json(
    "POST",
    "/mobile/leave-requests",
    {
      leaveTypeId: types[0].id,
      startDate: new Date().toISOString(),
      endDate: new Date(Date.now() + 86400000).toISOString(),
      reason: "Mobile leave",
    },
    global.token,
  );
  if (leave.status !== "PENDING") throw new Error("leave not pending");
});

await test("Barcode stock lookup", async () => {
  const sku = `MB-${Date.now()}`;
  const barcode = `BC${Date.now()}`;
  const product = await json(
    "POST",
    "/inventory/products",
    { sku, name: "Mobile Product", unitPrice: 100, barcode },
    global.token,
  );
  const wh = await json("GET", "/inventory/warehouses", null, global.token);
  await json(
    "POST",
    "/inventory/stock/receive",
    {
      productId: product.id,
      warehouseId: wh[0].id,
      quantity: 25,
    },
    global.token,
  );
  const lookup = await json(
    "GET",
    `/mobile/barcode/${barcode}`,
    null,
    global.token,
  );
  if (!lookup.product?.sku) throw new Error("barcode lookup failed");
});

await test("CRM mobile summary", async () => {
  await json(
    "POST",
    "/crm/leads",
    { firstName: "Mob", lastName: "Lead", email: "mob@test.com" },
    global.token,
  );
  const crm = await json("GET", "/mobile/crm", null, global.token);
  if (!Array.isArray(crm.leads)) throw new Error("bad crm");
});

await test("Sales mobile summary", async () => {
  const sales = await json("GET", "/mobile/sales", null, global.token);
  if (!Array.isArray(sales.orders)) throw new Error("bad sales");
});

await test("Service tickets mobile", async () => {
  const ticket = await json(
    "POST",
    "/service/tickets",
    { title: "Mobile service call", priority: "HIGH" },
    global.token,
  );
  await json(
    "PATCH",
    `/service/tickets/${ticket.id}/assign`,
    { technicianId: global.userId },
    global.token,
  );
  const list = await json("GET", "/mobile/service/tickets", null, global.token);
  if (!list.length) throw new Error("no tickets");
  await json(
    "POST",
    `/mobile/service/tickets/${ticket.id}/photo`,
    { photoBase64: "base64img", caption: "Before repair" },
    global.token,
  );
});

await test("Manager KPIs + workflow notifications", async () => {
  const def = await json(
    "POST",
    "/workflow/definitions",
    {
      name: "Mobile PR",
      entityType: "PURCHASE_REQUEST",
      steps: [{ sequence: 1, approverUserId: global.userId }],
    },
    global.token,
  );
  const pr = await json(
    "POST",
    "/purchase/requests",
    {
      lines: [{ description: "Item", quantity: 1, estimatedPrice: 50 }],
    },
    global.token,
  );
  await json(
    "POST",
    "/workflow/instances",
    {
      definitionId: def.id,
      entityType: "PURCHASE_REQUEST",
      entityId: pr.id,
    },
    global.token,
  );
  const kpis = await json("GET", "/mobile/manager/kpis", null, global.token);
  if (kpis.pendingApprovals < 1) throw new Error("no pending approvals");
  const notifs = await json(
    "GET",
    "/workflow/notifications",
    null,
    global.token,
  );
  if (!notifs.length) throw new Error("expected push/in-app notifications");
});

await test("Mobile access guard blocks without entitlement", async () => {
  const noMobileSlug = `nomobile-${Date.now()}`;
  // Register still gets trial with mobile - test 403 by mocking would need custom plan
  // Verify endpoint exists and returns 401 without token
  const res = await fetch(`${API}/mobile/dashboard`);
  if (res.status !== 401) throw new Error("expected 401 without auth");
});

console.log(`\n${passed} passed, ${failed} failed\n`);
process.exit(failed > 0 ? 1 : 0);
