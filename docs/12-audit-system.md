# Audit System

# Nexera Platform

## Overview

Comprehensive audit logging for compliance (SOC 2, GDPR) and operational visibility. Two log streams:

1. **Platform Audit Logs** (`public.audit_logs`) — Super Admin actions, tenant lifecycle
2. **Tenant Activity Logs** (`tenant_{slug}.activity_logs`) — User actions within a tenant

## What Gets Logged

### Platform Level

| Action               | Trigger                         |
| -------------------- | ------------------------------- |
| `TENANT_CREATE`      | New tenant provisioned          |
| `TENANT_SUSPEND`     | Super Admin suspends tenant     |
| `TENANT_ACTIVATE`    | Super Admin reactivates         |
| `IMPERSONATE_START`  | Super Admin impersonates client |
| `IMPERSONATE_END`    | Impersonation session ended     |
| `PLAN_CREATE/UPDATE` | Plan catalog changes            |
| `SETTINGS_UPDATE`    | Global platform settings        |

### Tenant Level

| Action                      | Trigger                          |
| --------------------------- | -------------------------------- |
| `USER_CREATE/UPDATE/DELETE` | User management                  |
| `ROLE_ASSIGN`               | Role changed for user            |
| `LEAD_CREATE/UPDATE/DELETE` | CRM operations                   |
| `INVOICE_CREATE`            | Sales operations                 |
| `STOCK_ADJUSTMENT`          | Inventory changes                |
| `JOURNAL_ENTRY`             | Accounting entries               |
| `LOGIN/LOGOUT`              | Authentication events            |
| `PERMISSION_DENIED`         | Failed authorization attempt     |
| `SETTINGS_UPDATE`           | Tenant settings/branding changes |
| `SUBSCRIPTION_CHANGE`       | Plan upgrade/downgrade           |

## Audit Entry Schema

```typescript
interface AuditEntry {
  id: string;
  actorId: string; // Who performed the action
  actorType: "PLATFORM" | "TENANT";
  tenantId?: string; // Which tenant (if applicable)
  action: string; // e.g., 'LEAD_UPDATE'
  resource: string; // e.g., 'crm/leads'
  resourceId?: string; // e.g., lead UUID
  before?: object; // State before change
  after?: object; // State after change
  ipAddress?: string;
  userAgent?: string;
  impersonatedBy?: string; // If action during impersonation
  createdAt: Date;
}
```

## Implementation

### Automatic (Interceptor)

```typescript
@UseInterceptors(AuditInterceptor)
@Controller('crm/leads')
export class LeadsController { ... }
```

The `AuditInterceptor` automatically logs all POST/PUT/PATCH/DELETE operations.

### Manual (Service)

```typescript
await this.auditService.log({
  actorId: user.id,
  actorType: "TENANT",
  tenantId: tenant.id,
  action: "SUBSCRIPTION_UPGRADE",
  resource: "subscription",
  resourceId: subscription.id,
  before: { planId: oldPlan.id },
  after: { planId: newPlan.id },
});
```

## Retention & Partitioning

| Log Type        | Retention | Partitioning       |
| --------------- | --------- | ------------------ |
| Platform audit  | 7 years   | Monthly partitions |
| Tenant activity | 3 years   | Monthly partitions |
| Auth events     | 1 year    | Monthly partitions |
| Failed auth     | 90 days   | No partition       |

## Query API

```
GET /platform/audit-logs?tenantId=&action=&from=&to=&page=1&limit=20
GET /tenant/audit-logs?action=&userId=&from=&to=&page=1&limit=20
```

## Security

- Audit logs are **append-only** — no UPDATE or DELETE permitted
- Separate DB role for audit writer (INSERT only)
- Audit log access requires `admin:read:audit` permission
- Sensitive fields (passwords, tokens) redacted in `before`/`after`

## Implementation Files

- `apps/api/src/modules/audit/audit.service.ts`
- `apps/api/src/modules/audit/audit.interceptor.ts`
- `packages/database/prisma/schema.prisma` — AuditLog, ActivityLog models
