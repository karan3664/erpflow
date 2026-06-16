# RBAC System

# Nexera Platform — Role-Based + Attribute-Based Access Control

## Model

```
User → Role → Permissions (many-to-many)
         ↓
       Scope (TENANT | BRANCH | DEPARTMENT)
```

## System Roles (Seeded per Tenant)

| Role               | Slug                 | Scope      | Description              |
| ------------------ | -------------------- | ---------- | ------------------------ |
| Client Admin       | `client-admin`       | TENANT     | Full tenant access       |
| Branch Manager     | `branch-manager`     | BRANCH     | Branch-scoped operations |
| Department Manager | `department-manager` | DEPARTMENT | Team management          |
| Employee           | `employee`           | DEPARTMENT | Module-assigned access   |

Custom roles can be created by Client Admin with any permission subset.

## Permission Format

```
{module}:{action}:{resource}

Examples:
  crm:read:leads
  crm:create:leads
  sales:read:invoices
  inventory:update:stock
  hrms:approve:leave
  admin:update:users
  *                          (wildcard — Client Admin only)
```

## Platform Roles (Super Admin)

| Role          | Access                            |
| ------------- | --------------------------------- |
| SUPER_ADMIN   | Full platform                     |
| SUPPORT_AGENT | Tenant view, impersonate, tickets |
| BILLING_ADMIN | Plans, invoices, revenue          |

## ABAC Attributes

Beyond role permissions, attribute-based checks apply:

| Attribute              | Check                                       | Example                               |
| ---------------------- | ------------------------------------------- | ------------------------------------- |
| `branchId`             | User.branchId === resource.branchId         | Branch manager sees only their branch |
| `departmentId`         | User.departmentId === resource.departmentId | Dept manager sees only their team     |
| `assignedTo`           | User.id === resource.assignedToId           | Employee sees only assigned leads     |
| `subscription.modules` | Module in entitlements                      | CRM routes require CRM module         |
| `subscription.status`  | Status is TRIAL or ACTIVE                   | Expired tenants blocked               |
| `tenant.status`        | Status is ACTIVE                            | Suspended tenants blocked             |

## Guard Implementation

```typescript
// Usage in controller
@UseGuards(JwtAuthGuard, ModuleEntitlementGuard, RbacGuard)
@RequireModule('CRM')
@Permissions('crm:read:leads')
@Get('leads')
findAll() { ... }
```

## Permission Caching

```
Redis key: user:permissions:{userId}
TTL: 120 seconds
Invalidation: on role change, permission change, user role assignment
```

## Branch Scoping (Automatic)

Repository layer auto-filters by branch for branch-scoped roles:

```typescript
async findLeads(user: AuthUser, filters: LeadFilters) {
  const where: Prisma.LeadWhereInput = { ...filters };

  if (user.role === 'branch-manager') {
    where.branchId = user.branchId;
  }
  if (user.role === 'employee') {
    where.assignedToId = user.userId;
  }

  return this.tenantPrisma.client.lead.findMany({ where });
}
```

## Default Permission Matrix

| Permission             | Client Admin | Branch Mgr | Dept Mgr |   Employee   |
| ---------------------- | :----------: | :--------: | :------: | :----------: |
| crm:read:leads         |      ✓       |     ✓      |    ✓     | ✓ (assigned) |
| crm:create:leads       |      ✓       |     ✓      |    ✓     |      ✗       |
| crm:delete:leads       |      ✓       |     ✓      |    ✗     |      ✗       |
| sales:read:invoices    |      ✓       |     ✓      |    ✗     |      ✗       |
| inventory:update:stock |      ✓       |     ✓      |    ✗     |      ✗       |
| hrms:approve:leave     |      ✓       |     ✓      |    ✓     |      ✗       |
| admin:update:users     |      ✓       |     ✗      |    ✗     |      ✗       |
| admin:update:billing   |      ✓       |     ✗      |    ✗     |      ✗       |

## Implementation Files

- `packages/shared/src/constants/permissions.ts` — Permission definitions
- `packages/shared/src/constants/roles.ts` — Role definitions
- `apps/api/src/modules/rbac/rbac.service.ts` — Permission resolution
- `apps/api/src/common/guards/rbac.guard.ts` — NestJS guard
- `apps/web/src/hooks/use-permission.ts` — Frontend hook
