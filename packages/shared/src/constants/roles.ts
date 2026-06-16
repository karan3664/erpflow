export const ROLES = {
  SUPER_ADMIN: "super-admin",
  CLIENT_ADMIN: "client-admin",
  BRANCH_MANAGER: "branch-manager",
  DEPARTMENT_MANAGER: "department-manager",
  EMPLOYEE: "employee",
} as const;

export type RoleSlug = (typeof ROLES)[keyof typeof ROLES];

export const ROLE_HIERARCHY: Record<RoleSlug, number> = {
  [ROLES.SUPER_ADMIN]: 100,
  [ROLES.CLIENT_ADMIN]: 80,
  [ROLES.BRANCH_MANAGER]: 60,
  [ROLES.DEPARTMENT_MANAGER]: 40,
  [ROLES.EMPLOYEE]: 20,
};
