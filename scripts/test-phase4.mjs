#!/usr/bin/env node
/** Phase 4 integration test — Service + Manufacturing + Projects + Documents + Workflow */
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

const slug = `phase4-${Date.now()}`;
const email = `admin@${slug}.test`;
const password = "TestPass123!";

console.log(`\nERPFlow Phase 4 Tests → ${API}\n`);

await test("Register tenant with Phase 4 modules", async () => {
  const d = await json("POST", "/auth/register", {
    companyName: "Phase4 Test Co",
    slug,
    email,
    password,
    firstName: "Phase",
    lastName: "Four",
    planCode: "trial",
  });
  global.token = d.accessToken;
  global.userId = d.user.id;
  const mods = d.tenant.modules ?? [];
  for (const m of [
    "SERVICE",
    "MANUFACTURING",
    "PROJECTS",
    "DOCUMENTS",
    "WORKFLOW",
  ]) {
    if (!mods.includes(m)) throw new Error(`Missing module ${m}`);
  }
});

// Products for manufacturing
await test("Setup products for manufacturing", async () => {
  const fg = await json(
    "POST",
    "/inventory/products",
    { sku: `FG-${Date.now()}`, name: "Finished Good", unitPrice: 2000 },
    global.token,
  );
  const comp = await json(
    "POST",
    "/inventory/products",
    { sku: `RM-${Date.now()}`, name: "Component", unitPrice: 100 },
    global.token,
  );
  global.fgId = fg.id;
  global.compId = comp.id;
  const wh = await json("GET", "/inventory/warehouses", null, global.token);
  global.warehouseId = wh.find((w) => w.code === "MAIN")?.id ?? wh[0]?.id;
  await json(
    "POST",
    "/inventory/stock/receive",
    {
      productId: comp.id,
      warehouseId: global.warehouseId,
      quantity: 100,
    },
    global.token,
  );
});

// ── SERVICE ──
await test("Service dashboard + SLA", async () => {
  const d = await json("GET", "/service/dashboard", null, global.token);
  if (typeof d.tickets !== "number") throw new Error("bad dashboard");
  await json(
    "POST",
    "/service/sla-rules",
    {
      name: "Standard",
      priority: "MEDIUM",
      responseHours: 4,
      resolutionHours: 24,
    },
    global.token,
  );
});

await test("Service ticket → job card → OTP completion", async () => {
  const customer = await json(
    "POST",
    "/sales/customers",
    { name: "Service Customer", email: "svc@test.com" },
    global.token,
  );
  const ticket = await json(
    "POST",
    "/service/tickets",
    {
      title: "AC not cooling",
      description: "Urgent repair",
      customerId: customer.id,
      priority: "HIGH",
    },
    global.token,
  );
  await json(
    "PATCH",
    `/service/tickets/${ticket.id}/assign`,
    { technicianId: global.userId },
    global.token,
  );
  const kanban = await json("GET", "/service/kanban", null, global.token);
  const assigned = kanban.find((c) => c.status === "ASSIGNED");
  if (!assigned?.tickets?.length) throw new Error("kanban missing assigned");
  const { otp } = await json(
    "POST",
    `/service/tickets/${ticket.id}/request-otp`,
    {},
    global.token,
  );
  const done = await json(
    "POST",
    `/service/tickets/${ticket.id}/complete`,
    { otp, signature: "data:image/png;base64,signed" },
    global.token,
  );
  if (done.status !== "COMPLETED") throw new Error("ticket not completed");
});

await test("AMC contract", async () => {
  const customer = await json(
    "POST",
    "/sales/customers",
    { name: "AMC Customer" },
    global.token,
  );
  const amc = await json(
    "POST",
    "/service/amc",
    {
      customerId: customer.id,
      startDate: new Date().toISOString(),
      endDate: new Date(Date.now() + 365 * 86400000).toISOString(),
      amount: 50000,
    },
    global.token,
  );
  if (!amc.contractNumber) throw new Error("no amc number");
});

// ── MANUFACTURING ──
await test("BOM builder", async () => {
  const bom = await json(
    "POST",
    "/manufacturing/boms",
    {
      productId: global.fgId,
      name: "Standard BOM",
      lines: [{ componentProductId: global.compId, quantity: 2 }],
    },
    global.token,
  );
  global.bomId = bom.id;
  if (!bom.lines?.length) throw new Error("no bom lines");
});

await test("Production order → work orders → stock consumption", async () => {
  const order = await json(
    "POST",
    "/manufacturing/orders",
    {
      productId: global.fgId,
      bomId: global.bomId,
      quantity: 5,
    },
    global.token,
  );
  global.prodOrderId = order.id;
  await json(
    "PATCH",
    `/manufacturing/orders/${order.id}/start`,
    {},
    global.token,
  );
  for (const wo of order.workOrders) {
    await json(
      "PATCH",
      `/manufacturing/work-orders/${wo.id}/complete`,
      {},
      global.token,
    );
  }
  const stockBefore = await json("GET", "/inventory/stock", null, global.token);
  const beforeItem = stockBefore.find((s) => s.productId === global.compId);
  const completed = await json(
    "POST",
    `/manufacturing/orders/${order.id}/complete`,
    { warehouseId: global.warehouseId },
    global.token,
  );
  if (completed.status !== "COMPLETED") throw new Error("prod not completed");
  const stockAfter = await json("GET", "/inventory/stock", null, global.token);
  const afterItem = stockAfter.find((s) => s.productId === global.compId);
  if (Number(afterItem?.quantity ?? 0) >= Number(beforeItem?.quantity ?? 0)) {
    throw new Error("stock not consumed");
  }
});

await test("MRP calculation", async () => {
  const mrp = await json("POST", "/manufacturing/mrp/run", {}, global.token);
  if (!mrp.run?.id) throw new Error("no mrp run");
});

// ── PROJECTS & ASSETS ──
await test("Project + task + time tracking", async () => {
  const project = await json(
    "POST",
    "/projects",
    {
      code: `PRJ-${Date.now()}`,
      name: "ERP Rollout",
      status: "ACTIVE",
      startDate: new Date().toISOString(),
    },
    global.token,
  );
  await json(
    "POST",
    `/projects/${project.id}/tasks`,
    { title: "Setup modules" },
    global.token,
  );
  await json(
    "POST",
    `/projects/${project.id}/milestones`,
    {
      title: "Go Live",
      targetDate: new Date(Date.now() + 30 * 86400000).toISOString(),
    },
    global.token,
  );
  await json(
    "POST",
    "/projects/time-entries",
    {
      projectId: project.id,
      hours: 8,
      entryDate: new Date().toISOString(),
      description: "Planning",
    },
    global.token,
  );
  const d = await json("GET", "/projects/dashboard", null, global.token);
  if (d.projects < 1) throw new Error("no projects");
});

await test("Asset + maintenance + depreciation", async () => {
  const asset = await json(
    "POST",
    "/projects/assets",
    {
      assetCode: `AST-${Date.now()}`,
      name: "CNC Machine",
      category: "MACHINE",
      purchaseDate: new Date().toISOString(),
      purchaseCost: 500000,
      usefulLifeMonths: 60,
    },
    global.token,
  );
  await json(
    "POST",
    `/projects/assets/${asset.id}/maintenance`,
    {
      scheduledDate: new Date(Date.now() + 7 * 86400000).toISOString(),
      description: "Quarterly service",
    },
    global.token,
  );
  const dep = await json(
    "POST",
    `/projects/assets/${asset.id}/depreciate`,
    {},
    global.token,
  );
  if (!dep.amount && !dep.message) throw new Error("depreciation failed");
});

// ── DOCUMENTS ──
await test("Document upload + version + e-signature", async () => {
  const doc = await json(
    "POST",
    "/documents/upload",
    {
      title: "Service Agreement",
      category: "contracts",
      contentBase64: Buffer.from("v1 content").toString("base64"),
      expiresAt: new Date(Date.now() + 10 * 86400000).toISOString(),
    },
    global.token,
  );
  const v2 = await json(
    "POST",
    `/documents/${doc.id}/versions`,
    {
      contentBase64: Buffer.from("v2 signed").toString("base64"),
      signatureData: "sig:customer-accepted",
    },
    global.token,
  );
  if (v2.currentVersion !== 2) throw new Error("version not updated");
});

await test("Document expiry alerts", async () => {
  const alerts = await json(
    "GET",
    "/documents/expiry-alerts",
    null,
    global.token,
  );
  if (!Array.isArray(alerts)) throw new Error("bad alerts");
});

// ── WORKFLOW ──
await test("Workflow on purchase request", async () => {
  const vendor = await json(
    "POST",
    "/purchase/vendors",
    { name: "WF Vendor", code: "WFV" },
    global.token,
  );
  const def = await json(
    "POST",
    "/workflow/definitions",
    {
      name: "PR Approval",
      entityType: "PURCHASE_REQUEST",
      steps: [{ sequence: 1, approverUserId: global.userId }],
    },
    global.token,
  );
  const pr = await json(
    "POST",
    "/purchase/requests",
    {
      lines: [
        {
          productId: global.compId,
          description: "Component",
          quantity: 1,
          estimatedPrice: 100,
        },
      ],
    },
    global.token,
  );
  const inst = await json(
    "POST",
    "/workflow/instances",
    {
      definitionId: def.id,
      entityType: "PURCHASE_REQUEST",
      entityId: pr.id,
    },
    global.token,
  );
  const approved = await json(
    "PATCH",
    `/workflow/instances/${inst.id}/approve`,
    { comments: "Looks good" },
    global.token,
  );
  if (approved.status !== "APPROVED") throw new Error("workflow not approved");
  const prCheck = await json("GET", "/purchase/requests", null, global.token);
  const updated = prCheck.find((p) => p.id === pr.id);
  if (updated?.status !== "APPROVED") throw new Error("PR not approved");
});

await test("Workflow on leave request + notifications", async () => {
  const emp = await json(
    "POST",
    "/hrms/employees",
    {
      employeeCode: `E${Date.now()}`,
      firstName: "Leave",
      lastName: "Test",
      email: "leave@test.com",
      joinDate: new Date().toISOString(),
    },
    global.token,
  );
  const types = await json("GET", "/hrms/leave-types", null, global.token);
  const leave = await json(
    "POST",
    "/hrms/leave-requests",
    {
      employeeId: emp.id,
      leaveTypeId: types[0].id,
      startDate: new Date().toISOString(),
      endDate: new Date(Date.now() + 2 * 86400000).toISOString(),
      reason: "Personal",
    },
    global.token,
  );
  const def = await json(
    "POST",
    "/workflow/definitions",
    {
      name: "Leave Approval",
      entityType: "LEAVE_REQUEST",
      steps: [{ sequence: 1, approverUserId: global.userId }],
    },
    global.token,
  );
  const inst = await json(
    "POST",
    "/workflow/instances",
    {
      definitionId: def.id,
      entityType: "LEAVE_REQUEST",
      entityId: leave.id,
    },
    global.token,
  );
  await json(
    "PATCH",
    `/workflow/instances/${inst.id}/approve`,
    {},
    global.token,
  );
  await json(
    "POST",
    "/workflow/notification-preferences",
    { channel: "IN_APP", enabled: true, topics: ["approvals"] },
    global.token,
  );
  const inbox = await json("GET", "/workflow/inbox", null, global.token);
  const notifs = await json(
    "GET",
    "/workflow/notifications",
    null,
    global.token,
  );
  if (!Array.isArray(inbox)) throw new Error("bad inbox");
  if (!notifs.length) throw new Error("expected notifications");
});

console.log(`\n${passed} passed, ${failed} failed\n`);
process.exit(failed > 0 ? 1 : 0);
