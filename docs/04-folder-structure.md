# Folder Structure

# Nexera Platform Monorepo

```
nexera-platform/
├── .github/
│   └── workflows/
│       ├── ci.yml                    # Lint, test, build
│       ├── deploy-staging.yml        # Deploy to staging ECS
│       └── deploy-production.yml     # Deploy to production ECS
│
├── apps/
│   ├── api/                          # NestJS Backend
│   │   ├── src/
│   │   │   ├── main.ts
│   │   │   ├── app.module.ts
│   │   │   ├── common/
│   │   │   │   ├── decorators/       # @CurrentUser, @Tenant, @Permissions
│   │   │   │   ├── filters/          # HttpExceptionFilter
│   │   │   │   ├── guards/           # JwtAuth, Tenant, Rbac, ModuleEntitlement
│   │   │   │   ├── interceptors/     # Audit, Transform, Timeout
│   │   │   │   ├── pipes/            # ValidationPipe
│   │   │   │   └── utils/
│   │   │   ├── config/               # ConfigModule schemas
│   │   │   ├── modules/
│   │   │   │   ├── auth/
│   │   │   │   │   ├── auth.module.ts
│   │   │   │   │   ├── auth.controller.ts
│   │   │   │   │   ├── auth.service.ts
│   │   │   │   │   ├── strategies/   # jwt, refresh, local
│   │   │   │   │   └── dto/
│   │   │   │   ├── tenant/
│   │   │   │   │   ├── tenant.module.ts
│   │   │   │   │   ├── tenant.middleware.ts
│   │   │   │   │   ├── tenant.context.ts
│   │   │   │   │   ├── tenant.service.ts
│   │   │   │   │   └── tenant-provisioner.service.ts
│   │   │   │   ├── subscription/
│   │   │   │   │   ├── subscription.module.ts
│   │   │   │   │   ├── subscription.service.ts
│   │   │   │   │   ├── subscription.guard.ts
│   │   │   │   │   ├── billing.service.ts
│   │   │   │   │   └── jobs/         # expiry-check, renewal-reminder
│   │   │   │   ├── rbac/
│   │   │   │   │   ├── rbac.module.ts
│   │   │   │   │   ├── rbac.service.ts
│   │   │   │   │   └── permissions.constants.ts
│   │   │   │   ├── audit/
│   │   │   │   │   ├── audit.module.ts
│   │   │   │   │   ├── audit.service.ts
│   │   │   │   │   └── audit.interceptor.ts
│   │   │   │   ├── platform/         # Super Admin APIs
│   │   │   │   ├── users/
│   │   │   │   ├── branches/
│   │   │   │   ├── departments/
│   │   │   │   ├── notifications/
│   │   │   │   ├── crm/
│   │   │   │   ├── sales/
│   │   │   │   ├── inventory/
│   │   │   │   ├── purchase/
│   │   │   │   ├── accounts/
│   │   │   │   ├── hrms/
│   │   │   │   ├── service/
│   │   │   │   ├── manufacturing/
│   │   │   │   ├── assets/
│   │   │   │   ├── documents/
│   │   │   │   ├── workflow/
│   │   │   │   └── reports/
│   │   │   └── prisma/
│   │   │       ├── prisma.module.ts
│   │   │       └── tenant-prisma.service.ts
│   │   ├── test/
│   │   ├── Dockerfile
│   │   ├── nest-cli.json
│   │   ├── package.json
│   │   └── tsconfig.json
│   │
│   ├── web/                          # Client Portal (Next.js 15)
│   │   ├── src/
│   │   │   ├── app/
│   │   │   │   ├── (auth)/
│   │   │   │   │   ├── login/page.tsx
│   │   │   │   │   ├── register/page.tsx
│   │   │   │   │   └── forgot-password/page.tsx
│   │   │   │   ├── (dashboard)/
│   │   │   │   │   ├── layout.tsx
│   │   │   │   │   ├── page.tsx              # Dashboard home
│   │   │   │   │   ├── crm/
│   │   │   │   │   ├── sales/
│   │   │   │   │   ├── inventory/
│   │   │   │   │   ├── purchase/
│   │   │   │   │   ├── accounts/
│   │   │   │   │   ├── hrms/
│   │   │   │   │   ├── settings/
│   │   │   │   │   └── billing/
│   │   │   │   ├── api/                      # BFF routes (optional)
│   │   │   │   ├── layout.tsx
│   │   │   │   └── providers.tsx
│   │   │   ├── components/
│   │   │   │   ├── ui/                       # ShadCN
│   │   │   │   ├── layout/                   # Sidebar, Header, Breadcrumb
│   │   │   │   ├── modules/                  # Module-specific components
│   │   │   │   └── shared/
│   │   │   ├── hooks/
│   │   │   │   ├── use-auth.ts
│   │   │   │   ├── use-permission.ts
│   │   │   │   └── use-subscription.ts
│   │   │   ├── lib/
│   │   │   │   ├── api-client.ts
│   │   │   │   └── utils.ts
│   │   │   ├── store/
│   │   │   │   ├── index.ts
│   │   │   │   ├── auth.slice.ts
│   │   │   │   ├── tenant.slice.ts
│   │   │   │   └── ui.slice.ts
│   │   │   └── types/
│   │   ├── middleware.ts                     # Auth + tenant routing
│   │   ├── tailwind.config.ts
│   │   ├── next.config.ts
│   │   └── package.json
│   │
│   ├── admin/                        # Super Admin Panel (Next.js 15)
│   │   ├── src/
│   │   │   ├── app/
│   │   │   │   ├── (auth)/login/
│   │   │   │   ├── (dashboard)/
│   │   │   │   │   ├── page.tsx              # Platform dashboard
│   │   │   │   │   ├── tenants/
│   │   │   │   │   ├── plans/
│   │   │   │   │   ├── modules/
│   │   │   │   │   ├── billing/
│   │   │   │   │   ├── support/
│   │   │   │   │   ├── audit-logs/
│   │   │   │   │   └── settings/
│   │   │   │   └── layout.tsx
│   │   │   ├── components/
│   │   │   ├── hooks/
│   │   │   └── lib/
│   │   └── package.json
│   │
│   └── mobile/                       # React Native + Expo
│       ├── app/
│       │   ├── (auth)/
│       │   │   ├── login.tsx
│       │   │   └── otp.tsx
│       │   ├── (tabs)/
│       │   │   ├── index.tsx                 # Home
│       │   │   ├── attendance.tsx
│       │   │   ├── tasks.tsx
│       │   │   ├── crm.tsx
│       │   │   ├── inventory.tsx
│       │   │   └── profile.tsx
│       │   └── _layout.tsx
│       ├── src/
│       │   ├── api/
│       │   ├── components/
│       │   ├── hooks/
│       │   ├── store/
│       │   ├── sync/                         # Offline sync engine
│       │   └── utils/
│       ├── app.json
│       └── package.json
│
├── packages/
│   ├── database/                     # Prisma schema + client
│   │   ├── prisma/
│   │   │   ├── schema.prisma
│   │   │   ├── seed.ts
│   │   │   └── migrations/
│   │   └── src/index.ts
│   │
│   ├── shared/                       # Shared types & constants
│   │   └── src/
│   │       ├── types/
│   │       ├── constants/
│   │       │   ├── modules.ts
│   │       │   ├── permissions.ts
│   │       │   └── roles.ts
│   │       └── utils/
│   │
│   └── ui/                           # Shared ShadCN component library
│       └── src/
│           └── components/
│
├── infrastructure/
│   ├── docker/
│   │   ├── docker-compose.yml        # Local dev stack
│   │   ├── Dockerfile.api
│   │   ├── Dockerfile.web
│   │   └── Dockerfile.admin
│   ├── kubernetes/
│   │   ├── namespace.yaml
│   │   ├── api-deployment.yaml
│   │   ├── web-deployment.yaml
│   │   ├── worker-deployment.yaml
│   │   ├── ingress.yaml
│   │   ├── hpa.yaml
│   │   └── secrets.yaml
│   ├── nginx/
│   │   └── nginx.conf
│   └── scripts/
│       ├── provision-tenant.sh
│       ├── migrate-all-tenants.sh
│       └── backup-db.sh
│
├── docs/                             # Architecture & specs
│   ├── 01-PRD.md
│   ├── 02-system-architecture.md
│   ├── 03-database-erd.md
│   ├── 05-api-design.md
│   ├── 06-authentication-system.md
│   ├── 07-subscription-engine.md
│   ├── 08-backend-architecture.md
│   ├── 09-frontend-architecture.md
│   ├── 10-mobile-architecture.md
│   ├── 11-rbac-system.md
│   ├── 12-audit-system.md
│   ├── 13-devops-architecture.md
│   ├── 14-development-roadmap.md
│   └── 15-sprint-planning.md
│
├── .env.example
├── package.json
├── pnpm-workspace.yaml
├── turbo.json
└── README.md
```

## Module Naming Conventions

| Layer           | Convention                       | Example                        |
| --------------- | -------------------------------- | ------------------------------ |
| NestJS module   | `{feature}.module.ts`            | `crm.module.ts`                |
| Controller      | `{feature}.controller.ts`        | `leads.controller.ts`          |
| Service         | `{feature}.service.ts`           | `leads.service.ts`             |
| DTO             | `{action}-{feature}.dto.ts`      | `create-lead.dto.ts`           |
| Guard           | `{name}.guard.ts`                | `module-entitlement.guard.ts`  |
| React page      | `page.tsx` in route folder       | `app/crm/leads/page.tsx`       |
| Redux slice     | `{feature}.slice.ts`             | `auth.slice.ts`                |
| React Query key | `['module', 'resource', params]` | `['crm', 'leads', { status }]` |
