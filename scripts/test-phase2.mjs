#!/usr/bin/env node
/**
 * Phase 2 integration test — CRM + Sales + Inventory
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

const slug = `phase2-${Date.now()}`;
const email = `admin@${slug}.test`;
const password = "TestPass123!";

console.log(`\nERPFlow Phase 2 Tests → ${API}\n`);

await test("Register tenant with trial (CRM/Sales/Inventory modules)", async () => {
  const d = await json("POST", "/auth/register", {
    companyName: "Phase2 Test Co",
    slug,
    email,
    password,
    firstName: "Phase",
    lastName: "Two",
    planCode: "trial",
  });
  if (!d.accessToken) throw new Error("no token");
  global.token = d.accessToken;
  global.userId = d.user.id;
  if (!d.tenant.modules?.includes("CRM"))
    throw new Error("CRM module missing from subscription");
});

// ── CRM ──
await test("CRM dashboard", async () => {
  const d = await json("GET", "/crm/dashboard", null, global.token);
  if (typeof d.totalLeads !== "number") throw new Error("bad dashboard");
});

await test("Create lead", async () => {
  const d = await json(
    "POST",
    "/crm/leads",
    {
      firstName: "John",
      lastName: "Prospect",
      email: "john@prospect.com",
      source: "WEB",
      company: "Prospect Inc",
    },
    global.token,
  );
  if (!d.id) throw new Error("lead not created");
  global.leadId = d.id;
});

await test("Create scoring rule + re-score", async () => {
  await json(
    "POST",
    "/crm/scoring-rules",
    {
      name: "Has company",
      field: "company",
      operator: "exists",
      value: "",
      points: 20,
    },
    global.token,
  );
  const lead = await json(
    "PATCH",
    `/crm/leads/${global.leadId}`,
    { company: "Big Corp" },
    global.token,
  );
  if (lead.score < 20) throw new Error(`score too low: ${lead.score}`);
});

await test("Create assignment rule", async () => {
  await json(
    "POST",
    "/crm/assignment-rules",
    {
      name: "Web leads",
      criteria: { source: "WEB" },
      assignToUserId: global.userId,
      priority: 1,
    },
    global.token,
  );
});

await test("Convert lead to customer", async () => {
  const d = await json(
    "POST",
    `/crm/leads/${global.leadId}/convert`,
    {},
    global.token,
  );
  if (!d.customerId) throw new Error("not converted");
  global.customerId = d.customerId;
});

await test("Pipeline stages + opportunity", async () => {
  const stages = await json("GET", "/crm/pipeline/stages", null, global.token);
  if (!stages.length) throw new Error("no stages");
  const opp = await json(
    "POST",
    "/crm/opportunities",
    {
      title: "Big Deal",
      customerId: global.customerId,
      stageId: stages[0].id,
      amount: 50000,
    },
    global.token,
  );
  if (!opp.id) throw new Error("opp not created");
  global.oppId = opp.id;
});

await test("Move opportunity + pipeline board", async () => {
  const stages = await json("GET", "/crm/pipeline/stages", null, global.token);
  await json(
    "PATCH",
    `/crm/opportunities/${global.oppId}/stage`,
    { stageId: stages[2].id },
    global.token,
  );
  const board = await json("GET", "/crm/pipeline/board", null, global.token);
  if (!board.length) throw new Error("empty board");
});

await test("CRM activity + WhatsApp log", async () => {
  await json(
    "POST",
    "/crm/activities",
    {
      type: "CALL",
      subject: "Follow up call",
      leadId: global.leadId,
    },
    global.token,
  );
  await json(
    "POST",
    "/crm/communications/whatsapp",
    {
      leadId: global.leadId,
      body: "Hello from ERPFlow",
    },
    global.token,
  );
  const logs = await json("GET", "/crm/communications", null, global.token);
  if (!logs.length) throw new Error("no comm logs");
});

await test("Pipeline analytics", async () => {
  const d = await json("GET", "/crm/pipeline/analytics", null, global.token);
  if (typeof d.totalOpportunities !== "number")
    throw new Error("bad analytics");
});

// ── INVENTORY ──
await test("Create product + receive stock", async () => {
  const wh = await json("GET", "/inventory/warehouses", null, global.token);
  let warehouseId = wh[0]?.id;
  if (!warehouseId) {
    const w = await json(
      "POST",
      "/inventory/warehouses",
      { name: "Main", code: "MAIN2" },
      global.token,
    );
    warehouseId = w.id;
  }
  const product = await json(
    "POST",
    "/inventory/products",
    {
      sku: `SKU-${Date.now()}`,
      name: "Widget Pro",
      unitPrice: 999,
      barcode: `BC${Date.now()}`,
    },
    global.token,
  );
  global.productId = product.id;
  global.barcode = product.barcode;
  global.warehouseId = warehouseId;
  await json(
    "POST",
    "/inventory/stock/receive",
    {
      productId: product.id,
      warehouseId,
      quantity: 100,
    },
    global.token,
  );
});

await test("Barcode lookup", async () => {
  const d = await json(
    "GET",
    `/inventory/barcode/${global.barcode}`,
    null,
    global.token,
  );
  if (!d.item) throw new Error("barcode lookup failed");
});

await test("Inventory dashboard", async () => {
  const d = await json("GET", "/inventory/dashboard", null, global.token);
  if (Number(d.totalQty) < 100) throw new Error("stock not received");
});

// ── SALES ──
await test("Create quotation", async () => {
  const q = await json(
    "POST",
    "/sales/quotations",
    {
      customerId: global.customerId,
      lines: [
        {
          productId: global.productId,
          description: "Widget Pro",
          quantity: 5,
          unitPrice: 999,
          taxRate: 18,
        },
      ],
    },
    global.token,
  );
  if (!q.id) throw new Error("quote not created");
  global.quoteId = q.id;
});

await test("Accept quote → create order → confirm (reserves stock)", async () => {
  await json(
    "PATCH",
    `/sales/quotations/${global.quoteId}/accept`,
    {},
    global.token,
  );
  const order = await json(
    "POST",
    `/sales/orders/from-quote/${global.quoteId}`,
    {},
    global.token,
  );
  if (!order.id) throw new Error("order not created");
  global.orderId = order.id;
  const confirmed = await json(
    "PATCH",
    `/sales/orders/${global.orderId}/confirm`,
    {},
    global.token,
  );
  if (confirmed.status !== "CONFIRMED") throw new Error("not confirmed");
});

await test("Create invoice + PDF + payment", async () => {
  const inv = await json(
    "POST",
    `/sales/invoices/from-order/${global.orderId}`,
    {},
    global.token,
  );
  if (!inv.id) throw new Error("invoice not created");
  global.invoiceId = inv.id;
  const pdf = await json(
    "GET",
    `/sales/invoices/${global.invoiceId}/pdf`,
    null,
    global.token,
  );
  if (!pdf.html) throw new Error("no pdf html");
  await json(
    "POST",
    "/sales/payments",
    {
      invoiceId: global.invoiceId,
      amount: Number(inv.total),
      method: "UPI",
      reference: "TXN123",
    },
    global.token,
  );
});

await test("POS transaction (deducts stock)", async () => {
  const pos = await json(
    "POST",
    "/sales/pos",
    {
      lines: [{ productId: global.productId, quantity: 2, unitPrice: 999 }],
      paymentMethod: "CASH",
    },
    global.token,
  );
  if (!pos.transactionNumber) throw new Error("pos failed");
});

await test("Sales targets + report", async () => {
  const now = new Date();
  const end = new Date(now);
  end.setMonth(end.getMonth() + 1);
  await json(
    "POST",
    "/sales/targets",
    {
      userId: global.userId,
      periodStart: now.toISOString(),
      periodEnd: end.toISOString(),
      targetAmount: 100000,
    },
    global.token,
  );
  const report = await json("GET", "/sales/reports", null, global.token);
  if (typeof report.totalOrders !== "number") throw new Error("bad report");
});

await test("Stock transfer + adjustment", async () => {
  const warehouses = await json(
    "GET",
    "/inventory/warehouses",
    null,
    global.token,
  );
  const fromId = warehouses[0].id;
  let toId = warehouses[1]?.id;
  if (!toId) {
    const w = await json(
      "POST",
      "/inventory/warehouses",
      { name: "Secondary", code: "SEC" },
      global.token,
    );
    toId = w.id;
  }
  const transfer = await json(
    "POST",
    "/inventory/transfers",
    {
      fromWarehouseId: fromId,
      toWarehouseId: toId,
      lines: [{ productId: global.productId, quantity: 5 }],
    },
    global.token,
  );
  await json(
    "PATCH",
    `/inventory/transfers/${transfer.id}/receive`,
    {},
    global.token,
  );
  await json(
    "POST",
    "/inventory/adjustments",
    {
      warehouseId: fromId,
      reason: "Cycle count correction",
      lines: [{ productId: global.productId, quantity: -1 }],
    },
    global.token,
  );
});

console.log(`\n${passed} passed, ${failed} failed\n`);
process.exit(failed > 0 ? 1 : 0);
