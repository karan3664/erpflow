export const MODULES = {
  CRM: { code: "CRM", name: "CRM", icon: "users" },
  SALES: { code: "SALES", name: "Sales", icon: "shopping-cart" },
  PURCHASE: { code: "PURCHASE", name: "Purchase", icon: "truck" },
  INVENTORY: { code: "INVENTORY", name: "Inventory", icon: "package" },
  ACCOUNTS: { code: "ACCOUNTS", name: "Accounts", icon: "calculator" },
  HRMS: { code: "HRMS", name: "HRMS", icon: "user-check" },
  PAYROLL: { code: "PAYROLL", name: "Payroll", icon: "banknote" },
  MANUFACTURING: {
    code: "MANUFACTURING",
    name: "Manufacturing",
    icon: "factory",
  },
  SERVICE: { code: "SERVICE", name: "Service Management", icon: "wrench" },
  ASSETS: { code: "ASSETS", name: "Asset Management", icon: "building" },
  PROJECTS: { code: "PROJECTS", name: "Project Management", icon: "kanban" },
  HELPDESK: { code: "HELPDESK", name: "Help Desk", icon: "life-buoy" },
  DOCUMENTS: {
    code: "DOCUMENTS",
    name: "Document Management",
    icon: "file-text",
  },
  ANALYTICS: { code: "ANALYTICS", name: "Analytics", icon: "bar-chart" },
  REPORTS: { code: "REPORTS", name: "Reports", icon: "pie-chart" },
  VENDORS: { code: "VENDORS", name: "Vendor Management", icon: "store" },
  WORKFLOW: { code: "WORKFLOW", name: "Workflow Engine", icon: "git-branch" },
  NOTIFICATIONS: {
    code: "NOTIFICATIONS",
    name: "Notification Engine",
    icon: "bell",
  },
  API: { code: "API", name: "API Management", icon: "code" },
} as const;

export type ModuleCode = keyof typeof MODULES;
