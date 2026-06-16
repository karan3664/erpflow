# Backend Architecture

# Nexera Platform — NestJS

## Design Principles

1. **Modular monolith** — Single deployable API with clear module boundaries; extract to microservices only when proven necessary
2. **Tenant-first** — Every tenant-scoped request flows through TenantMiddleware → TenantContext → TenantPrismaService
3. **Guard chain** — Authentication → Subscription → Module → RBAC before any business logic
4. **Event-driven side effects** — Notifications, emails, audit via BullMQ queues (never block HTTP response)
5. **Idempotent operations** — All webhook handlers and payment flows safe to retry

## Module Dependency Graph

```
AppModule
├── ConfigModule (global)
├── ThrottlerModule (rate limiting)
├── PrismaModule (global)
├── AuthModule
├── TenantModule
├── SubscriptionModule
├── RbacModule
├── AuditModule
├── PlatformModule (Super Admin)
├── UsersModule
├── BranchesModule
├── DepartmentsModule
├── NotificationsModule
├── CrmModule
├── SalesModule
├── InventoryModule
├── PurchaseModule
├── AccountsModule
├── HrmsModule
├── ServiceModule
├── ManufacturingModule
├── AssetsModule
├── DocumentsModule
├── WorkflowModule
└── ReportsModule
```

## Request Lifecycle

```
1. HTTP Request arrives
2. TenantMiddleware resolves tenant → sets AsyncLocalStorage context
3. Global ValidationPipe validates DTO
4. JwtAuthGuard validates token → attaches user to request
5. SubscriptionGuard checks tenant subscription active
6. ModuleEntitlementGuard checks module in subscription
7. RbacGuard checks required permissions
8. Controller handler executes via TenantPrismaService.withTenant()
9. AuditInterceptor logs write operations
10. TransformInterceptor wraps response in standard envelope
```

## TenantPrismaService Pattern

All tenant-scoped database operations MUST use:

```typescript
await this.tenantPrisma.withTenant(async () => {
  return this.tenantPrisma.client.lead.findMany({ where: { status: "NEW" } });
});
```

Never query tenant tables without setting `search_path`.

## Queue Workers (BullMQ)

| Queue           | Jobs                                          | Concurrency |
| --------------- | --------------------------------------------- | ----------- |
| `notifications` | email, sms, push, whatsapp                    | 10          |
| `billing`       | invoice-generate, payment-retry, expiry-check | 5           |
| `reports`       | pdf-generate, excel-export, scheduled-report  | 3           |
| `tenant`        | schema-provision, schema-migrate              | 2           |
| `sync`          | mobile-sync-batch                             | 5           |

## Error Handling

Global `HttpExceptionFilter` transforms all errors to standard envelope:

```json
{
  "success": false,
  "error": { "code": "VALIDATION_ERROR", "message": "...", "details": [...] }
}
```

## Caching (Redis)

```typescript
// Cache keys
tenant:config:{tenantId}       // TTL 5min
user:permissions:{userId}      // TTL 2min
subscription:entitlements:{tenantId}  // TTL 1min
dashboard:kpi:{tenantId}:{widget}     // TTL 30sec
```

## API Versioning

- URI versioning: `/api/v1/`, `/api/v2/`
- Controllers use `@Controller({ path: 'crm/leads', version: '1' })`
- Breaking changes require new version; old version supported 12 months

## Testing Strategy

| Layer            | Tool              | Coverage Target                              |
| ---------------- | ----------------- | -------------------------------------------- |
| Unit             | Jest              | Services, guards, utilities — 80%            |
| Integration      | Jest + Supertest  | Auth, tenant isolation — 100% critical paths |
| E2E              | Jest + test DB    | Full registration → login → CRUD flow        |
| Tenant isolation | Custom test suite | Zero cross-tenant leak — mandatory           |

## Key Files

| File                                            | Purpose                              |
| ----------------------------------------------- | ------------------------------------ |
| `src/main.ts`                                   | Bootstrap, Swagger, CORS, versioning |
| `src/app.module.ts`                             | Root module, middleware registration |
| `src/modules/tenant/tenant.middleware.ts`       | Tenant resolution                    |
| `src/modules/tenant/tenant.context.ts`          | AsyncLocalStorage context            |
| `src/prisma/tenant-prisma.service.ts`           | Schema-scoped queries                |
| `src/common/guards/rbac.guard.ts`               | Permission enforcement               |
| `src/common/guards/module-entitlement.guard.ts` | Subscription gating                  |
