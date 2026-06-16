import { PrismaClient } from "@prisma/client";
import * as bcrypt from "bcrypt";

const prisma = new PrismaClient();

const MODULES = [
  { code: "CRM", name: "CRM", basePriceMonthly: 999 },
  { code: "SALES", name: "Sales", basePriceMonthly: 1499 },
  { code: "INVENTORY", name: "Inventory", basePriceMonthly: 1499 },
  { code: "PURCHASE", name: "Purchase", basePriceMonthly: 999 },
  { code: "ACCOUNTS", name: "Accounts", basePriceMonthly: 1999 },
  { code: "HRMS", name: "HRMS", basePriceMonthly: 999 },
  { code: "PAYROLL", name: "Payroll", basePriceMonthly: 799 },
  { code: "SERVICE", name: "Service Management", basePriceMonthly: 1499 },
  { code: "MANUFACTURING", name: "Manufacturing", basePriceMonthly: 1999 },
  { code: "PROJECTS", name: "Projects & Assets", basePriceMonthly: 1499 },
  { code: "DOCUMENTS", name: "Document Management", basePriceMonthly: 799 },
  { code: "REPORTS", name: "Reports & Analytics", basePriceMonthly: 499 },
  { code: "HELPDESK", name: "Help Desk", basePriceMonthly: 799 },
  { code: "API", name: "API Management", basePriceMonthly: 999 },
  { code: "WORKFLOW", name: "Workflow Engine", basePriceMonthly: 799 },
];

const PLANS = [
  {
    code: "trial",
    name: "Free Trial",
    billingCycle: "TRIAL" as const,
    basePrice: 0,
    maxUsers: 5,
    maxBranches: 1,
    trialDays: 14,
    mobileAccess: true,
    apiAccess: true,
  },
  {
    code: "starter-monthly",
    name: "Starter Monthly",
    billingCycle: "MONTHLY" as const,
    basePrice: 2999,
    maxUsers: 10,
    maxBranches: 2,
    trialDays: 0,
    mobileAccess: true,
    stripePriceId: "price_starter_monthly",
    razorpayPlanId: "plan_starter_monthly",
  },
  {
    code: "business-quarterly",
    name: "Business Quarterly",
    billingCycle: "QUARTERLY" as const,
    basePrice: 7999,
    maxUsers: 50,
    maxBranches: 10,
    trialDays: 0,
    mobileAccess: true,
    apiAccess: true,
  },
  {
    code: "enterprise-yearly",
    name: "Enterprise Yearly",
    billingCycle: "YEARLY" as const,
    basePrice: 29999,
    maxUsers: 500,
    maxBranches: 100,
    trialDays: 0,
    mobileAccess: true,
    apiAccess: true,
    isFullSuite: true,
  },
  {
    code: "lifetime",
    name: "Lifetime",
    billingCycle: "LIFETIME" as const,
    basePrice: 99999,
    maxUsers: 1000,
    maxBranches: 200,
    trialDays: 0,
    mobileAccess: true,
    apiAccess: true,
    isFullSuite: true,
  },
];

const PERMISSIONS = [
  {
    slug: "*",
    module: "admin",
    action: "*",
    resource: "*",
    description: "Full access",
  },
  {
    slug: "admin:read:users",
    module: "admin",
    action: "read",
    resource: "users",
  },
  {
    slug: "admin:write:users",
    module: "admin",
    action: "write",
    resource: "users",
  },
  {
    slug: "admin:read:settings",
    module: "admin",
    action: "read",
    resource: "settings",
  },
  {
    slug: "admin:write:settings",
    module: "admin",
    action: "write",
    resource: "settings",
  },
  {
    slug: "admin:write:billing",
    module: "admin",
    action: "write",
    resource: "billing",
  },
  { slug: "crm:read:leads", module: "crm", action: "read", resource: "leads" },
  {
    slug: "crm:write:leads",
    module: "crm",
    action: "write",
    resource: "leads",
  },
  {
    slug: "sales:read:customers",
    module: "sales",
    action: "read",
    resource: "customers",
  },
  {
    slug: "sales:write:customers",
    module: "sales",
    action: "write",
    resource: "customers",
  },
  {
    slug: "sales:read:quotations",
    module: "sales",
    action: "read",
    resource: "quotations",
  },
  {
    slug: "sales:write:quotations",
    module: "sales",
    action: "write",
    resource: "quotations",
  },
  {
    slug: "sales:read:orders",
    module: "sales",
    action: "read",
    resource: "orders",
  },
  {
    slug: "sales:write:orders",
    module: "sales",
    action: "write",
    resource: "orders",
  },
  {
    slug: "sales:read:invoices",
    module: "sales",
    action: "read",
    resource: "invoices",
  },
  {
    slug: "sales:write:invoices",
    module: "sales",
    action: "write",
    resource: "invoices",
  },
  {
    slug: "inventory:read:products",
    module: "inventory",
    action: "read",
    resource: "products",
  },
  {
    slug: "inventory:write:products",
    module: "inventory",
    action: "write",
    resource: "products",
  },
  {
    slug: "inventory:read:stock",
    module: "inventory",
    action: "read",
    resource: "stock",
  },
  {
    slug: "inventory:write:stock",
    module: "inventory",
    action: "write",
    resource: "stock",
  },
  {
    slug: "purchase:read:vendors",
    module: "purchase",
    action: "read",
    resource: "vendors",
  },
  {
    slug: "purchase:write:vendors",
    module: "purchase",
    action: "write",
    resource: "vendors",
  },
  {
    slug: "purchase:read:orders",
    module: "purchase",
    action: "read",
    resource: "orders",
  },
  {
    slug: "purchase:write:orders",
    module: "purchase",
    action: "write",
    resource: "orders",
  },
  {
    slug: "accounts:read:ledger",
    module: "accounts",
    action: "read",
    resource: "ledger",
  },
  {
    slug: "accounts:write:ledger",
    module: "accounts",
    action: "write",
    resource: "ledger",
  },
  {
    slug: "accounts:read:reports",
    module: "accounts",
    action: "read",
    resource: "reports",
  },
  {
    slug: "hrms:read:employees",
    module: "hrms",
    action: "read",
    resource: "employees",
  },
  {
    slug: "hrms:write:employees",
    module: "hrms",
    action: "write",
    resource: "employees",
  },
  {
    slug: "hrms:read:attendance",
    module: "hrms",
    action: "read",
    resource: "attendance",
  },
  {
    slug: "hrms:write:attendance",
    module: "hrms",
    action: "write",
    resource: "attendance",
  },
  {
    slug: "hrms:read:leave",
    module: "hrms",
    action: "read",
    resource: "leave",
  },
  {
    slug: "hrms:write:leave",
    module: "hrms",
    action: "write",
    resource: "leave",
  },
  {
    slug: "hrms:approve:leave",
    module: "hrms",
    action: "approve",
    resource: "leave",
  },
  {
    slug: "service:read:tickets",
    module: "service",
    action: "read",
    resource: "tickets",
  },
  {
    slug: "service:write:tickets",
    module: "service",
    action: "write",
    resource: "tickets",
  },
  {
    slug: "manufacturing:read:boms",
    module: "manufacturing",
    action: "read",
    resource: "boms",
  },
  {
    slug: "manufacturing:write:boms",
    module: "manufacturing",
    action: "write",
    resource: "boms",
  },
  {
    slug: "manufacturing:read:orders",
    module: "manufacturing",
    action: "read",
    resource: "orders",
  },
  {
    slug: "manufacturing:write:orders",
    module: "manufacturing",
    action: "write",
    resource: "orders",
  },
  {
    slug: "projects:read:projects",
    module: "projects",
    action: "read",
    resource: "projects",
  },
  {
    slug: "projects:write:projects",
    module: "projects",
    action: "write",
    resource: "projects",
  },
  {
    slug: "projects:read:assets",
    module: "projects",
    action: "read",
    resource: "assets",
  },
  {
    slug: "projects:write:assets",
    module: "projects",
    action: "write",
    resource: "assets",
  },
  {
    slug: "documents:read:library",
    module: "documents",
    action: "read",
    resource: "library",
  },
  {
    slug: "documents:write:library",
    module: "documents",
    action: "write",
    resource: "library",
  },
  {
    slug: "workflow:read:definitions",
    module: "workflow",
    action: "read",
    resource: "definitions",
  },
  {
    slug: "workflow:write:definitions",
    module: "workflow",
    action: "write",
    resource: "definitions",
  },
  {
    slug: "workflow:read:instances",
    module: "workflow",
    action: "read",
    resource: "instances",
  },
  {
    slug: "workflow:write:instances",
    module: "workflow",
    action: "write",
    resource: "instances",
  },
  {
    slug: "workflow:approve:instances",
    module: "workflow",
    action: "approve",
    resource: "instances",
  },
  {
    slug: "reports:read:analytics",
    module: "reports",
    action: "read",
    resource: "analytics",
  },
  {
    slug: "reports:write:analytics",
    module: "reports",
    action: "write",
    resource: "analytics",
  },
  {
    slug: "helpdesk:read:tickets",
    module: "helpdesk",
    action: "read",
    resource: "tickets",
  },
  {
    slug: "helpdesk:write:tickets",
    module: "helpdesk",
    action: "write",
    resource: "tickets",
  },
  {
    slug: "api:read:keys",
    module: "api",
    action: "read",
    resource: "keys",
  },
  {
    slug: "api:write:keys",
    module: "api",
    action: "write",
    resource: "keys",
  },
  {
    slug: "api:read:usage",
    module: "api",
    action: "read",
    resource: "usage",
  },
  {
    slug: "api:read:webhooks",
    module: "api",
    action: "read",
    resource: "webhooks",
  },
  {
    slug: "api:write:webhooks",
    module: "api",
    action: "write",
    resource: "webhooks",
  },
];

async function main() {
  console.log("Seeding ERPFlow SaaS...");

  for (const mod of MODULES) {
    await prisma.moduleCatalog.upsert({
      where: { code: mod.code },
      create: mod,
      update: mod,
    });
  }

  for (const plan of PLANS) {
    await prisma.plan.upsert({
      where: { code: plan.code },
      create: plan,
      update: plan,
    });
  }

  for (const perm of PERMISSIONS) {
    await prisma.permission.upsert({
      where: { slug: perm.slug },
      create: perm,
      update: perm,
    });
  }

  const enterprisePlan = await prisma.plan.findUnique({
    where: { code: "enterprise-yearly" },
  });
  const trialPlan = await prisma.plan.findUnique({ where: { code: "trial" } });
  const starterPlan = await prisma.plan.findUnique({
    where: { code: "starter-monthly" },
  });
  const trialModules = await prisma.moduleCatalog.findMany({
    where: {
      code: {
        in: [
          "CRM",
          "SALES",
          "INVENTORY",
          "PURCHASE",
          "ACCOUNTS",
          "HRMS",
          "PAYROLL",
          "SERVICE",
          "MANUFACTURING",
          "PROJECTS",
          "DOCUMENTS",
          "WORKFLOW",
          "REPORTS",
          "HELPDESK",
          "API",
        ],
      },
    },
  });

  for (const plan of [enterprisePlan, trialPlan, starterPlan].filter(Boolean)) {
    const allModules =
      plan!.code === "enterprise-yearly"
        ? await prisma.moduleCatalog.findMany()
        : plan!.code === "starter-monthly"
          ? trialModules.filter((m) =>
              ["CRM", "SALES", "INVENTORY"].includes(m.code),
            )
          : trialModules;
    for (const mod of allModules) {
      await prisma.planModule.upsert({
        where: {
          planId_moduleId: { planId: plan!.id, moduleId: mod.id },
        },
        create: { planId: plan!.id, moduleId: mod.id },
        update: {},
      });
    }
  }

  const passwordHash = await bcrypt.hash("SuperAdmin@123", 12);
  await prisma.platformUser.upsert({
    where: { email: "admin@erpflow.io" },
    create: {
      email: "admin@erpflow.io",
      passwordHash,
      firstName: "Super",
      lastName: "Admin",
      role: "SUPER_ADMIN",
    },
    update: {},
  });

  console.log("Done. Super Admin: admin@erpflow.io / SuperAdmin@123");

  // Phase 8 — Pilot tenants
  const pilots = [
    {
      slug: "pilot-textiles",
      name: "Sarjan Textiles Pvt Ltd",
      email: "admin@pilot-textiles.test",
    },
    {
      slug: "pilot-auto",
      name: "Metro Auto Components",
      email: "admin@pilot-auto.test",
    },
    {
      slug: "pilot-foods",
      name: "FreshFoods Distribution",
      email: "admin@pilot-foods.test",
    },
  ];
  const pilotPassword = await bcrypt.hash("Pilot@123", 12);

  for (const pilot of pilots) {
    const existing = await prisma.tenant.findUnique({
      where: { slug: pilot.slug },
    });
    if (existing) continue;

    const tenant = await prisma.tenant.create({
      data: {
        name: pilot.name,
        slug: pilot.slug,
        contactEmail: pilot.email,
        status: "ACTIVE",
        settings: {
          onboarding: {
            profile: true,
            branch: true,
            team: true,
            modules: true,
            billing: true,
            completedAt: new Date().toISOString(),
          },
          pilot: true,
        },
        branding: { create: { brandName: pilot.name } },
      },
    });

    const adminRole = await prisma.role.create({
      data: {
        tenantId: tenant.id,
        name: "Client Admin",
        slug: "client-admin",
        scope: "TENANT",
        isSystem: true,
      },
    });
    const allPerms = await prisma.permission.findMany({
      where: { slug: "*" },
    });
    if (allPerms[0]) {
      await prisma.rolePermission.create({
        data: { roleId: adminRole.id, permissionId: allPerms[0].id },
      });
    }

    await prisma.user.create({
      data: {
        tenantId: tenant.id,
        email: pilot.email,
        passwordHash: pilotPassword,
        firstName: "Pilot",
        lastName: "Admin",
        roleId: adminRole.id,
        status: "ACTIVE",
      },
    });

    await prisma.branch.create({
      data: {
        tenantId: tenant.id,
        name: "Head Office",
        code: "HO",
        isHeadOffice: true,
      },
    });

    if (starterPlan) {
      const endsAt = new Date();
      endsAt.setMonth(endsAt.getMonth() + 1);
      const sub = await prisma.subscription.create({
        data: {
          tenantId: tenant.id,
          planId: starterPlan.id,
          status: "ACTIVE",
          startsAt: new Date(),
          endsAt,
          autoRenew: true,
          currentUsers: 1,
          currentBranches: 1,
        },
      });
      const starterMods = await prisma.planModule.findMany({
        where: { planId: starterPlan.id },
      });
      for (const m of starterMods) {
        await prisma.subscriptionModule.create({
          data: { subscriptionId: sub.id, moduleId: m.moduleId },
        });
      }
    }
  }
  console.log(
    "Pilot tenants: pilot-textiles, pilot-auto, pilot-foods (Pilot@123)",
  );
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
