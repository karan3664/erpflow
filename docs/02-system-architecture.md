# System Architecture

# Nexera Platform

---

## 1. High-Level Architecture

```mermaid
flowchart TB
    subgraph Clients
        WEB[Web App<br/>Next.js 15]
        ADMIN[Super Admin<br/>Next.js 15]
        MOBILE[Mobile App<br/>React Native + Expo]
    end

    subgraph Edge
        CDN[CloudFront CDN]
        NGINX[Nginx / ALB]
        WAF[AWS WAF]
    end

    subgraph Application
        API[NestJS API<br/>REST + Swagger]
        WORKERS[BullMQ Workers<br/>Notifications, Billing, Reports]
    end

    subgraph Data
        PG[(PostgreSQL<br/>Schema Multi-Tenancy)]
        REDIS[(Redis<br/>Cache + Sessions + Queues)]
        S3[(AWS S3<br/>Documents + Assets)]
    end

    subgraph External
        STRIPE[Stripe]
        RAZOR[ Razorpay]
        FCM[Firebase FCM]
        SES[Email / SMS / WhatsApp]
    end

    WEB --> CDN --> NGINX
    ADMIN --> CDN
    MOBILE --> NGINX
    NGINX --> WAF --> API
    API --> PG
    API --> REDIS
    API --> S3
    API --> WORKERS
    WORKERS --> REDIS
    WORKERS --> PG
    WORKERS --> SES
    WORKERS --> FCM
    API --> STRIPE
    API --> RAZOR
```

---

## 2. Multi-Tenant Architecture (Schema-Based)

```mermaid
flowchart LR
    subgraph Request Flow
        REQ[HTTP Request] --> TM[Tenant Middleware]
        TM --> TC[Tenant Context]
        TC --> RM[Route Handler]
        RM --> PS[Prisma Service<br/>SET search_path]
        PS --> DB[(PostgreSQL)]
    end

    subgraph PostgreSQL Schemas
        PUBLIC[public schema<br/>Tenants, Plans, Platform Users]
        T1[tenant_acme<br/>Users, CRM, Inventory...]
        T2[tenant_globex<br/>Users, CRM, Inventory...]
        TN[tenant_...]
    end

    PS --> PUBLIC
    PS --> T1
    PS --> T2
    PS --> TN
```

### Tenant Resolution Order

1. Custom domain CNAME → lookup tenant by domain
2. Subdomain `{slug}.nexera.io` → lookup by slug
3. Header `X-Tenant-ID` (API/mobile)
4. JWT claim `tenantId` (authenticated requests)

### Isolation Guarantees

- Each tenant schema is created via migration runner on provisioning
- Prisma client sets `search_path` per request via AsyncLocalStorage context
- Platform queries always use `public` schema explicitly
- Integration tests verify zero cross-tenant leakage

---

## 3. Backend Module Architecture (NestJS)

```mermaid
flowchart TB
    subgraph Core Modules
        AUTH[Auth Module]
        TENANT[Tenant Module]
        USER[User Module]
        RBAC[RBAC Module]
        SUB[Subscription Module]
        BILLING[Billing Module]
        AUDIT[Audit Module]
        NOTIF[Notification Module]
    end

    subgraph Business Modules
        CRM[CRM Module]
        SALES[Sales Module]
        INV[Inventory Module]
        PUR[Purchase Module]
        ACC[Accounts Module]
        HRMS[HRMS Module]
        SVC[Service Module]
        MFG[Manufacturing Module]
        ASSET[Asset Module]
        DOC[Document Module]
        WF[Workflow Module]
        RPT[Reports Module]
    end

    subgraph Infrastructure
        PRISMA[Prisma Module]
        REDIS_M[Redis Module]
        QUEUE[BullMQ Module]
        S3_M[S3 Module]
        GUARD[Guards & Interceptors]
    end

    AUTH --> RBAC
    TENANT --> PRISMA
    SUB --> BILLING
    CRM --> WF
    SALES --> INV
    PUR --> INV
    ALL --> AUDIT
```

---

## 4. Authentication Flow

```mermaid
sequenceDiagram
    participant C as Client
    participant API as NestJS API
    participant R as Redis
    participant DB as PostgreSQL

    C->>API: POST /auth/login {email, password, tenantSlug}
    API->>DB: Validate user in tenant schema
    API->>API: Verify bcrypt password
    alt MFA enabled
        API->>C: 200 {requiresMfa: true, mfaToken}
        C->>API: POST /auth/mfa/verify {mfaToken, code}
    end
    API->>API: Generate JWT (access + refresh)
    API->>R: Store refresh token + session
    API->>DB: Create audit log entry
    API->>C: 200 {accessToken, refreshToken, user}

    Note over C,API: Subsequent requests
    C->>API: GET /api/v1/leads [Authorization: Bearer]
    API->>API: JwtAuthGuard → TenantGuard → RbacGuard
    API->>DB: Query tenant schema
    API->>C: 200 {data}
```

---

## 5. Subscription State Machine

```mermaid
stateDiagram-v2
    [*] --> TRIAL: Tenant created
    TRIAL --> ACTIVE: Payment / trial convert
    ACTIVE --> PAST_DUE: Payment failed
    PAST_DUE --> ACTIVE: Payment recovered
    PAST_DUE --> SUSPENDED: Grace period expired
    ACTIVE --> CANCELLED: User cancels
    SUSPENDED --> ACTIVE: Reactivation
    CANCELLED --> EXPIRED: End of billing period
    EXPIRED --> ACTIVE: Renewal
    EXPIRED --> DELETED: Retention period over
    SUSPENDED --> EXPIRED: No renewal
```

---

## 6. Frontend Architecture

```mermaid
flowchart TB
    subgraph Next.js Web App
        APP[App Router]
        LAYOUT[Layouts<br/>Auth / Dashboard / Module]
        STORE[Redux Toolkit<br/>Auth, Tenant, UI]
        QUERY[React Query<br/>Server State]
        HOOKS[Custom Hooks]
        COMP[ShadCN Components]
    end

    subgraph Module Routes
        CRM_R[/crm/*]
        SALES_R[/sales/*]
        INV_R[/inventory/*]
        HRMS_R[/hrms/*]
    end

    APP --> LAYOUT
    LAYOUT --> STORE
    LAYOUT --> QUERY
    QUERY --> API_CLIENT[API Client<br/>Axios + Interceptors]
    LAYOUT --> CRM_R
    LAYOUT --> SALES_R
    LAYOUT --> INV_R
    LAYOUT --> HRMS_R
```

### Route Protection

- Middleware checks JWT cookie / header
- Module routes gated by subscription entitlements
- Permission checks via `usePermission()` hook

---

## 7. Mobile Architecture

```mermaid
flowchart TB
    subgraph Expo App
        NAV[React Navigation]
        AUTH_S[Auth Stack]
        MAIN[Main Tab Navigator]
        SYNC[Offline Sync Engine]
        STORE_M[Zustand + MMKV]
        API_M[API Client]
    end

    subgraph Features
        ATT[Attendance + Geo]
        CRM_M[CRM Mobile]
        INV_M[Inventory Scan]
        SVC_M[Service Tickets]
    end

    NAV --> AUTH_S
    NAV --> MAIN
    MAIN --> ATT
    MAIN --> CRM_M
    MAIN --> INV_M
    MAIN --> SVC_M
    SYNC --> STORE_M
    SYNC --> API_M
    API_M --> API[NestJS API]
```

---

## 8. Deployment Architecture (AWS)

```mermaid
flowchart TB
    subgraph AWS
        R53[Route 53]
        CF[CloudFront]
        ALB[Application Load Balancer]

        subgraph ECS Cluster
            API_SVC[API Service<br/>NestJS x N]
            WEB_SVC[Web Service<br/>Next.js x N]
            ADMIN_SVC[Admin Service]
            WORKER_SVC[Worker Service<br/>BullMQ]
        end

        subgraph Data Layer
            RDS[(RDS PostgreSQL<br/>Multi-AZ)]
            ELASTICACHE[(ElastiCache Redis)]
            S3_BKT[S3 Bucket]
        end

        CW[CloudWatch Logs + Metrics]
        SECRETS[Secrets Manager]
    end

    R53 --> CF
    CF --> ALB
    ALB --> API_SVC
    ALB --> WEB_SVC
    ALB --> ADMIN_SVC
    API_SVC --> RDS
    API_SVC --> ELASTICACHE
    WORKER_SVC --> ELASTICACHE
    WORKER_SVC --> RDS
    API_SVC --> S3_BKT
    API_SVC --> CW
```

---

## 9. Security Layers

| Layer          | Mechanism                               |
| -------------- | --------------------------------------- |
| Network        | AWS WAF, security groups, VPC isolation |
| Transport      | TLS 1.3, HSTS                           |
| Authentication | JWT + refresh rotation, MFA             |
| Authorization  | RBAC + ABAC guards, module entitlements |
| Tenant         | Middleware + schema isolation           |
| Data           | AES-256 field encryption, S3 SSE        |
| Audit          | Immutable audit log stream              |
| Rate Limit     | Redis-backed per-tenant rate limiter    |

---

## 10. Event-Driven Components

| Event                  | Publisher       | Consumer                          |
| ---------------------- | --------------- | --------------------------------- |
| `tenant.created`       | Tenant Service  | Schema Provisioner, Welcome Email |
| `subscription.expired` | Billing Cron    | Access Revoker, Notification      |
| `user.invited`         | User Service    | Email Worker                      |
| `lead.assigned`        | CRM Service     | Push Notification Worker          |
| `approval.pending`     | Workflow Engine | Email + In-App Notification       |
| `report.scheduled`     | Report Service  | PDF Generator Worker              |

---

## 11. API Versioning Strategy

- URL prefix: `/api/v1/`, `/api/v2/`
- Breaking changes only in new version
- Deprecation header: `Sunset: Sat, 01 Jan 2028 00:00:00 GMT`
- Minimum 12-month support for previous version

---

## 12. Caching Strategy

| Data                      | TTL    | Store      |
| ------------------------- | ------ | ---------- |
| Tenant config/branding    | 5 min  | Redis      |
| User permissions          | 2 min  | Redis      |
| Subscription entitlements | 1 min  | Redis      |
| Dashboard KPIs            | 30 sec | Redis      |
| Static assets             | 1 year | CloudFront |

Invalidation triggers: subscription change, role change, settings update.
