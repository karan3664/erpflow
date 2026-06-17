/** Subscription module code (plan) ↔ permission prefix (role) */
export const MODULE_TO_PERMISSION_PREFIX: Record<string, string> = {
  CRM: "crm",
  SALES: "sales",
  PURCHASE: "purchase",
  INVENTORY: "inventory",
  ACCOUNTS: "accounts",
  HRMS: "hrms",
  SERVICE: "service",
  MANUFACTURING: "manufacturing",
  PROJECTS: "projects",
  DOCUMENTS: "documents",
  WORKFLOW: "workflow",
  REPORTS: "reports",
  HELPDESK: "helpdesk",
  API: "api",
};

export const PERMISSION_MODULE_LABELS: Record<string, string> = {
  crm: "CRM",
  sales: "Sales",
  purchase: "Purchase",
  inventory: "Inventory",
  accounts: "Accounts",
  hrms: "HRMS",
  service: "Service",
  manufacturing: "Manufacturing",
  projects: "Projects",
  documents: "Documents",
  workflow: "Approvals",
  reports: "Analytics",
  helpdesk: "Helpdesk",
  api: "API & Webhooks",
  admin: "Admin & Settings",
};

export interface NavAccessRule {
  href: string;
  /** Tenant plan module code — omit for settings-only items */
  moduleCode?: string;
  /** Any permission with this prefix grants access (e.g. crm → crm:read:leads) */
  permissionModule?: string;
  /** Specific permission slugs — user needs at least one */
  permissions?: string[];
  /** Always visible when logged in */
  always?: boolean;
}

export const NAV_ACCESS_RULES: NavAccessRule[] = [
  { href: "/dashboard", always: true },
  { href: "/crm", moduleCode: "CRM", permissionModule: "crm" },
  { href: "/crm/leads", moduleCode: "CRM", permissionModule: "crm" },
  { href: "/crm/pipeline", moduleCode: "CRM", permissionModule: "crm" },
  { href: "/sales", moduleCode: "SALES", permissionModule: "sales" },
  { href: "/sales/quotations", moduleCode: "SALES", permissionModule: "sales" },
  { href: "/sales/customers", moduleCode: "SALES", permissionModule: "sales" },
  {
    href: "/inventory",
    moduleCode: "INVENTORY",
    permissionModule: "inventory",
  },
  { href: "/purchase", moduleCode: "PURCHASE", permissionModule: "purchase" },
  { href: "/accounts", moduleCode: "ACCOUNTS", permissionModule: "accounts" },
  { href: "/hrms", moduleCode: "HRMS", permissionModule: "hrms" },
  { href: "/service", moduleCode: "SERVICE", permissionModule: "service" },
  {
    href: "/manufacturing",
    moduleCode: "MANUFACTURING",
    permissionModule: "manufacturing",
  },
  { href: "/projects", moduleCode: "PROJECTS", permissionModule: "projects" },
  {
    href: "/documents",
    moduleCode: "DOCUMENTS",
    permissionModule: "documents",
  },
  { href: "/workflow", moduleCode: "WORKFLOW", permissionModule: "workflow" },
  {
    href: "/analytics",
    moduleCode: "REPORTS",
    permissionModule: "reports",
  },
  { href: "/helpdesk", moduleCode: "HELPDESK", permissionModule: "helpdesk" },
  {
    href: "/settings/billing",
    permissions: ["admin:write:billing"],
  },
  {
    href: "/settings/branding",
    permissions: ["admin:read:settings", "admin:write:settings"],
  },
  {
    href: "/settings/api",
    moduleCode: "API",
    permissionModule: "api",
  },
  {
    href: "/settings/users",
    permissions: ["admin:read:users", "admin:write:users"],
  },
  {
    href: "/settings/roles",
    permissions: ["admin:write:users"],
  },
  {
    href: "/settings/branches",
    permissions: ["admin:read:settings", "admin:write:settings"],
  },
];

export interface AccessContext {
  modules: string[];
  permissions: string[];
}

export function hasFullAccess(permissions: string[]): boolean {
  return permissions.includes("*");
}

export function hasPermissionModule(
  permissions: string[],
  modulePrefix: string,
): boolean {
  if (hasFullAccess(permissions)) return true;
  const prefix = `${modulePrefix}:`;
  return permissions.some((p) => p.startsWith(prefix));
}

export function hasAnyPermission(
  permissions: string[],
  required: string[],
): boolean {
  if (hasFullAccess(permissions)) return true;
  return required.some((p) => permissions.includes(p));
}

export function canAccessNavRule(
  rule: NavAccessRule,
  ctx: AccessContext,
): boolean {
  if (rule.always) return true;

  if (rule.moduleCode && !ctx.modules.includes(rule.moduleCode)) {
    return false;
  }

  if (hasFullAccess(ctx.permissions)) return true;

  if (rule.permissions?.length) {
    return hasAnyPermission(ctx.permissions, rule.permissions);
  }

  if (rule.permissionModule) {
    return hasPermissionModule(ctx.permissions, rule.permissionModule);
  }

  return true;
}

export function findNavRuleForPath(pathname: string): NavAccessRule | null {
  const sorted = [...NAV_ACCESS_RULES].sort(
    (a, b) => b.href.length - a.href.length,
  );
  for (const rule of sorted) {
    if (pathname === rule.href || pathname.startsWith(`${rule.href}/`)) {
      return rule;
    }
  }
  return null;
}

export function canAccessPath(pathname: string, ctx: AccessContext): boolean {
  const rule = findNavRuleForPath(pathname);
  if (!rule) return true;
  return canAccessNavRule(rule, ctx);
}
