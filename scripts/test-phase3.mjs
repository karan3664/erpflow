#!/usr/bin/env node
/** Phase 3 integration test — Purchase + Accounts + HRMS */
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

const slug = `phase3-${Date.now()}`;
const email = `admin@${slug}.test`;
const password = "TestPass123!";

console.log(`\nERPFlow Phase 3 Tests → ${API}\n`);

await test("Register tenant with Phase 3 modules", async () => {
  const d = await json("POST", "/auth/register", {
    companyName: "Phase3 Test Co",
    slug,
    email,
    password,
    firstName: "Phase",
    lastName: "Three",
    planCode: "trial",
  });
  global.token = d.accessToken;
  global.userId = d.user.id;
  const mods = d.tenant.modules ?? [];
  if (
    !mods.includes("PURCHASE") ||
    !mods.includes("ACCOUNTS") ||
    !mods.includes("HRMS")
  ) {
    throw new Error(`Missing modules: ${mods.join(",")}`);
  }
});

// Setup product for purchase flow
await test("Create product for PO flow", async () => {
  const p = await json(
    "POST",
    "/inventory/products",
    {
      sku: `P3-${Date.now()}`,
      name: "Raw Material",
      unitPrice: 500,
    },
    global.token,
  );
  global.productId = p.id;
  const wh = await json("GET", "/inventory/warehouses", null, global.token);
  global.warehouseId = wh.find((w) => w.code === "MAIN")?.id ?? wh[0]?.id;
});

// ── PURCHASE ──
await test("Purchase dashboard", async () => {
  const d = await json("GET", "/purchase/dashboard", null, global.token);
  if (typeof d.vendors !== "number") throw new Error("bad dashboard");
});

await test("Create vendor", async () => {
  const v = await json(
    "POST",
    "/purchase/vendors",
    {
      name: "Acme Supplies",
      code: `V${Date.now()}`,
      email: "vendor@test.com",
      gstin: "27AAAAA0000A1Z5",
    },
    global.token,
  );
  global.vendorId = v.id;
});

await test("Purchase request + approve", async () => {
  const pr = await json(
    "POST",
    "/purchase/requests",
    {
      notes: "Office supplies",
      lines: [
        {
          productId: global.productId,
          description: "Raw Material",
          quantity: 50,
          estimatedPrice: 500,
        },
      ],
    },
    global.token,
  );
  global.prId = pr.id;
  await json("PATCH", `/purchase/requests/${pr.id}/approve`, {}, global.token);
});

await test("Vendor quotation + comparison", async () => {
  await json(
    "POST",
    "/purchase/quotations",
    {
      vendorId: global.vendorId,
      lines: [{ description: "Raw Material", quantity: 50, unitPrice: 480 }],
    },
    global.token,
  );
  const cmp = await json(
    "GET",
    `/purchase/quotations/compare?vendorIds=${global.vendorId}`,
    null,
    global.token,
  );
  if (!cmp.length) throw new Error("no comparison");
});

await test("PO → GRN → stock update", async () => {
  const po = await json(
    "POST",
    "/purchase/orders",
    {
      vendorId: global.vendorId,
      lines: [
        {
          productId: global.productId,
          description: "Raw Material",
          quantity: 50,
          unitPrice: 480,
          taxRate: 18,
        },
      ],
    },
    global.token,
  );
  global.poId = po.id;
  const grn = await json(
    "POST",
    "/purchase/grns",
    {
      purchaseOrderId: po.id,
      warehouseId: global.warehouseId,
      lines: [{ productId: global.productId, quantity: 50 }],
    },
    global.token,
  );
  if (!grn.grnNumber) throw new Error("GRN failed");
  const stock = await json("GET", "/inventory/stock", null, global.token);
  const item = stock.find((s) => s.productId === global.productId);
  if (!item || Number(item.quantity) < 50) throw new Error("stock not updated");
});

// ── ACCOUNTS ──
await test("Chart of accounts seeded", async () => {
  const chart = await json("GET", "/accounts/chart", null, global.token);
  if (chart.length < 5) throw new Error("chart not seeded");
  global.cashAccount = chart.find((a) => a.code === "1000")?.id;
  global.arAccount = chart.find((a) => a.code === "1100")?.id;
});

await test("Tax config", async () => {
  const taxes = await json("GET", "/accounts/tax-config", null, global.token);
  if (!taxes.length) throw new Error("no tax configs");
});

await test("Journal entry + post", async () => {
  const entry = await json(
    "POST",
    "/accounts/journal",
    {
      description: "Test entry",
      lines: [
        { accountId: global.cashAccount, debit: 1000, credit: 0 },
        { accountId: global.arAccount, debit: 0, credit: 1000 },
      ],
    },
    global.token,
  );
  await json("PATCH", `/accounts/journal/${entry.id}/post`, {}, global.token);
});

await test("Trial balance", async () => {
  const tb = await json("GET", "/accounts/trial-balance", null, global.token);
  if (!tb.length) throw new Error("empty trial balance");
});

await test("AR/AP + financial reports", async () => {
  const arap = await json("GET", "/accounts/ar-ap", null, global.token);
  const reports = await json("GET", "/accounts/reports", null, global.token);
  if (!reports.profitAndLoss || !reports.balanceSheet)
    throw new Error("missing reports");
  if (typeof arap.accountsReceivable !== "number") throw new Error("bad ar/ap");
});

await test("Bank account + reconciliation", async () => {
  const bank = await json(
    "POST",
    "/accounts/bank-accounts",
    {
      name: "Operating Account",
      accountNumber: "1234567890",
      bankName: "HDFC",
      balance: 100000,
    },
    global.token,
  );
  const recon = await json(
    "POST",
    "/accounts/bank-reconciliation",
    {
      bankAccountId: bank.id,
      statementDate: new Date().toISOString(),
      statementBalance: 100000,
    },
    global.token,
  );
  if (Math.abs(Number(recon.difference)) > 0.01)
    throw new Error("recon mismatch");
});

// Sales invoice for auto journal
await test("Auto journal from sales", async () => {
  const customer = await json(
    "POST",
    "/sales/customers",
    { name: "Test Customer", email: "c@test.com" },
    global.token,
  );
  const quote = await json(
    "POST",
    "/sales/quotations",
    {
      customerId: customer.id,
      lines: [
        {
          productId: global.productId,
          description: "Item",
          quantity: 1,
          unitPrice: 1000,
          taxRate: 18,
        },
      ],
    },
    global.token,
  );
  await json("PATCH", `/sales/quotations/${quote.id}/accept`, {}, global.token);
  const order = await json(
    "POST",
    `/sales/orders/from-quote/${quote.id}`,
    {},
    global.token,
  );
  const inv = await json(
    "POST",
    `/sales/invoices/from-order/${order.id}`,
    {},
    global.token,
  );
  const je = await json(
    "POST",
    `/accounts/auto-journal/invoice/${inv.id}`,
    {},
    global.token,
  );
  if (je.status !== "POSTED") throw new Error("journal not posted");
});

// ── HRMS ──
await test("HRMS dashboard", async () => {
  const d = await json("GET", "/hrms/dashboard", null, global.token);
  if (typeof d.employees !== "number") throw new Error("bad hrms dashboard");
});

await test("Create employee + shift", async () => {
  const emp = await json(
    "POST",
    "/hrms/employees",
    {
      employeeCode: `EMP${Date.now()}`,
      firstName: "Raj",
      lastName: "Kumar",
      email: "raj@test.com",
      joinDate: new Date().toISOString(),
    },
    global.token,
  );
  global.employeeId = emp.id;
  await json(
    "POST",
    "/hrms/shifts",
    { name: "General", startTime: "09:00", endTime: "18:00" },
    global.token,
  );
});

await test("Attendance check-in/out", async () => {
  await json(
    "POST",
    "/hrms/attendance/check-in",
    {
      employeeId: global.employeeId,
      latitude: 19.076,
      longitude: 72.8777,
    },
    global.token,
  );
  await json(
    "POST",
    "/hrms/attendance/check-out",
    { employeeId: global.employeeId },
    global.token,
  );
  const att = await json("GET", "/hrms/attendance", null, global.token);
  if (!att.length) throw new Error("no attendance");
});

await test("Leave request + approve", async () => {
  const types = await json("GET", "/hrms/leave-types", null, global.token);
  const leave = await json(
    "POST",
    "/hrms/leave-requests",
    {
      employeeId: global.employeeId,
      leaveTypeId: types[0].id,
      startDate: "2026-07-01",
      endDate: "2026-07-02",
      reason: "Personal",
    },
    global.token,
  );
  await json(
    "PATCH",
    `/hrms/leave-requests/${leave.id}/approve`,
    {},
    global.token,
  );
});

await test("Payroll processing", async () => {
  const structure = await json(
    "POST",
    "/hrms/salary-structures",
    {
      name: "Standard",
      baseSalary: 50000,
      components: [{ name: "HRA", amount: 10000 }],
    },
    global.token,
  );
  await json(
    "POST",
    `/hrms/employees/${global.employeeId}/salary`,
    {
      salaryStructureId: structure.id,
    },
    global.token,
  );
  const now = new Date();
  const end = new Date(now);
  end.setMonth(end.getMonth() + 1);
  const run = await json(
    "POST",
    "/hrms/payroll/process",
    {
      periodStart: now.toISOString(),
      periodEnd: end.toISOString(),
    },
    global.token,
  );
  if (!run.payslips?.length) throw new Error("no payslips");
});

await test("Performance review + recruitment", async () => {
  await json(
    "POST",
    "/hrms/performance",
    {
      employeeId: global.employeeId,
      managerId: global.userId,
      period: "2026-H1",
      rating: 4,
      comments: "Good performance",
    },
    global.token,
  );
  const job = await json(
    "POST",
    "/hrms/recruitment/jobs",
    {
      title: "Software Engineer",
      department: "Engineering",
      description: "Full stack developer",
    },
    global.token,
  );
  await json(
    "POST",
    `/hrms/recruitment/jobs/${job.id}/apply`,
    {
      name: "Applicant One",
      email: "applicant@test.com",
    },
    global.token,
  );
  const jobs = await json("GET", "/hrms/recruitment/jobs", null, global.token);
  if (!jobs[0]?.applications?.length) throw new Error("no applications");
});

console.log(`\n${passed} passed, ${failed} failed\n`);
process.exit(failed > 0 ? 1 : 0);
