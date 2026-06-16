import { ModuleCode } from "./modules";

type PermissionAction =
  | "create"
  | "read"
  | "update"
  | "delete"
  | "approve"
  | "export";

function perm(
  module: string,
  action: PermissionAction,
  resource = "*",
): string {
  return `${module.toLowerCase()}:${action}:${resource}`;
}

export const PERMISSIONS = {
  CRM: {
    LEADS_READ: perm("crm", "read", "leads"),
    LEADS_WRITE: perm("crm", "create", "leads"),
    LEADS_DELETE: perm("crm", "delete", "leads"),
    OPPORTUNITIES_READ: perm("crm", "read", "opportunities"),
    OPPORTUNITIES_WRITE: perm("crm", "create", "opportunities"),
  },
  SALES: {
    QUOTATIONS_READ: perm("sales", "read", "quotations"),
    QUOTATIONS_WRITE: perm("sales", "create", "quotations"),
    INVOICES_READ: perm("sales", "read", "invoices"),
    INVOICES_WRITE: perm("sales", "create", "invoices"),
  },
  INVENTORY: {
    PRODUCTS_READ: perm("inventory", "read", "products"),
    PRODUCTS_WRITE: perm("inventory", "create", "products"),
    STOCK_READ: perm("inventory", "read", "stock"),
    STOCK_TRANSFER: perm("inventory", "update", "stock"),
  },
  HRMS: {
    EMPLOYEES_READ: perm("hrms", "read", "employees"),
    EMPLOYEES_WRITE: perm("hrms", "create", "employees"),
    ATTENDANCE_READ: perm("hrms", "read", "attendance"),
    LEAVE_APPROVE: perm("hrms", "approve", "leave"),
  },
  ADMIN: {
    USERS_MANAGE: perm("admin", "update", "users"),
    ROLES_MANAGE: perm("admin", "update", "roles"),
    SETTINGS_MANAGE: perm("admin", "update", "settings"),
    BILLING_MANAGE: perm("admin", "update", "billing"),
  },
} as const;

export const DEFAULT_ROLE_PERMISSIONS: Record<string, string[]> = {
  "client-admin": ["*"],
  "branch-manager": [
    PERMISSIONS.CRM.LEADS_READ,
    PERMISSIONS.CRM.LEADS_WRITE,
    PERMISSIONS.SALES.QUOTATIONS_READ,
    PERMISSIONS.INVENTORY.STOCK_READ,
    PERMISSIONS.HRMS.ATTENDANCE_READ,
    PERMISSIONS.HRMS.LEAVE_APPROVE,
  ],
  "department-manager": [
    PERMISSIONS.CRM.LEADS_READ,
    PERMISSIONS.HRMS.ATTENDANCE_READ,
    PERMISSIONS.HRMS.LEAVE_APPROVE,
  ],
  employee: [PERMISSIONS.CRM.LEADS_READ, PERMISSIONS.HRMS.ATTENDANCE_READ],
};
