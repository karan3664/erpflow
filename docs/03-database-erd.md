# Database Entity Relationship Diagram

# Nexera Platform

---

## 1. Platform Schema (`public`)

```mermaid
erDiagram
    PLATFORM_USER ||--o{ AUDIT_LOG : creates
    TENANT ||--o{ SUBSCRIPTION : has
    TENANT ||--o| TENANT_BRANDING : has
    TENANT ||--o| TENANT_DOMAIN : has
    PLAN ||--o{ SUBSCRIPTION : defines
    PLAN ||--o{ PLAN_MODULE : includes
    MODULE_CATALOG ||--o{ PLAN_MODULE : referenced_by
    SUBSCRIPTION ||--o{ SUBSCRIPTION_MODULE : entitles
    SUBSCRIPTION ||--o{ INVOICE : generates
    SUBSCRIPTION ||--o{ PAYMENT : receives
    TENANT ||--o{ SUPPORT_TICKET : opens
    TENANT ||--o{ USAGE_METER : tracks

    PLATFORM_USER {
        uuid id PK
        string email UK
        string password_hash
        enum role "SUPER_ADMIN"
        boolean mfa_enabled
        timestamp created_at
    }

    TENANT {
        uuid id PK
        string slug UK
        string name
        string schema_name UK
        enum status "ACTIVE|SUSPENDED|EXPIRED|DELETED"
        string contact_email
        string contact_phone
        jsonb settings
        timestamp created_at
        timestamp suspended_at
    }

    TENANT_BRANDING {
        uuid id PK
        uuid tenant_id FK
        string logo_url
        string brand_name
        string primary_color
        string secondary_color
        jsonb email_templates
    }

    TENANT_DOMAIN {
        uuid id PK
        uuid tenant_id FK
        string domain UK
        boolean verified
        string ssl_status
    }

    MODULE_CATALOG {
        uuid id PK
        string code UK "CRM|SALES|INVENTORY..."
        string name
        string description
        decimal base_price_monthly
        boolean is_active
    }

    PLAN {
        uuid id PK
        string name
        string code UK
        enum billing_cycle "MONTHLY|QUARTERLY|YEARLY|TRIAL"
        decimal base_price
        int max_users
        int max_branches
        bigint max_storage_bytes
        boolean mobile_access
        boolean api_access
        int trial_days
        boolean is_active
    }

    PLAN_MODULE {
        uuid id PK
        uuid plan_id FK
        uuid module_id FK
    }

    SUBSCRIPTION {
        uuid id PK
        uuid tenant_id FK
        uuid plan_id FK
        enum status "TRIAL|ACTIVE|PAST_DUE|SUSPENDED|CANCELLED|EXPIRED"
        timestamp starts_at
        timestamp ends_at
        timestamp trial_ends_at
        boolean auto_renew
        string stripe_subscription_id
        string razorpay_subscription_id
        int current_users
        int current_branches
        bigint current_storage_bytes
    }

    SUBSCRIPTION_MODULE {
        uuid id PK
        uuid subscription_id FK
        uuid module_id FK
        timestamp activated_at
    }

    INVOICE {
        uuid id PK
        uuid subscription_id FK
        string invoice_number UK
        decimal amount
        enum status "DRAFT|SENT|PAID|OVERDUE|VOID"
        timestamp due_date
        timestamp paid_at
        string pdf_url
    }

    PAYMENT {
        uuid id PK
        uuid invoice_id FK
        decimal amount
        enum provider "STRIPE|RAZORPAY"
        string external_id
        enum status "PENDING|COMPLETED|FAILED|REFUNDED"
        jsonb metadata
        timestamp created_at
    }

    USAGE_METER {
        uuid id PK
        uuid tenant_id FK
        enum metric "STORAGE|API_CALLS|USERS|BRANCHES"
        bigint value
        timestamp recorded_at
    }

    SUPPORT_TICKET {
        uuid id PK
        uuid tenant_id FK
        string subject
        enum priority "LOW|MEDIUM|HIGH|CRITICAL"
        enum status "OPEN|IN_PROGRESS|RESOLVED|CLOSED"
        uuid assigned_to FK
        timestamp created_at
    }

    AUDIT_LOG {
        uuid id PK
        uuid actor_id
        string actor_type "PLATFORM|TENANT"
        uuid tenant_id
        string action
        string resource
        jsonb before
        jsonb after
        string ip_address
        string user_agent
        timestamp created_at
    }
```

---

## 2. Tenant Schema (`tenant_{slug}`)

Each tenant gets an identical schema structure. All tables include `branch_id` where applicable for branch-scoped data.

```mermaid
erDiagram
    BRANCH ||--o{ DEPARTMENT : contains
    DEPARTMENT ||--o{ USER : employs
    ROLE ||--o{ USER : assigned
    ROLE ||--o{ ROLE_PERMISSION : has
    PERMISSION ||--o{ ROLE_PERMISSION : granted

    USER ||--o{ USER_SESSION : has
    USER ||--o{ ACTIVITY_LOG : generates

    BRANCH ||--o{ CUSTOMER : serves
    BRANCH ||--o{ WAREHOUSE : operates
    BRANCH ||--o{ EMPLOYEE : employs

    CUSTOMER ||--o{ LEAD : originates
    LEAD ||--o{ OPPORTUNITY : converts
    OPPORTUNITY ||--o{ QUOTATION : produces
    QUOTATION ||--o{ SALES_ORDER : becomes
    SALES_ORDER ||--o{ INVOICE_T : billed
    INVOICE_T ||--o{ PAYMENT_T : paid

    VENDOR ||--o{ PURCHASE_ORDER : supplies
    PURCHASE_ORDER ||--o{ GRN : received

    PRODUCT ||--o{ PRODUCT_VARIANT : has
    PRODUCT ||--o{ STOCK_ITEM : tracked
    WAREHOUSE ||--o{ STOCK_ITEM : stores
    STOCK_ITEM ||--o{ STOCK_MOVEMENT : history

    EMPLOYEE ||--o{ ATTENDANCE : records
    EMPLOYEE ||--o{ LEAVE_REQUEST : submits
    EMPLOYEE ||--o{ PAYROLL_RUN : paid

    CHART_OF_ACCOUNT ||--o{ JOURNAL_ENTRY : posts
    JOURNAL_ENTRY ||--o{ JOURNAL_LINE : contains

    SERVICE_TICKET ||--o{ JOB_CARD : creates
    ASSET ||--o{ MAINTENANCE_LOG : serviced

    DOCUMENT ||--o{ DOCUMENT_VERSION : versions
    WORKFLOW ||--o{ WORKFLOW_STEP : defines
    WORKFLOW_INSTANCE ||--o{ APPROVAL : requires

    NOTIFICATION ||--o{ USER : sent_to

    BRANCH {
        uuid id PK
        string name
        string code UK
        string address
        string city
        string state
        string country
        boolean is_head_office
        boolean is_active
    }

    DEPARTMENT {
        uuid id PK
        uuid branch_id FK
        string name
        uuid manager_id FK
        boolean is_active
    }

    USER {
        uuid id PK
        uuid branch_id FK
        uuid department_id FK
        uuid role_id FK
        string email UK
        string password_hash
        string first_name
        string last_name
        string phone
        enum status "ACTIVE|INACTIVE|SUSPENDED"
        boolean email_verified
        boolean phone_verified
        boolean mfa_enabled
        string mfa_secret
        timestamp last_login_at
    }

    ROLE {
        uuid
        uuid id PK
        string name UK
        string slug UK
        enum scope "PLATFORM|BRANCH|DEPARTMENT"
        boolean is_system
    }

    PERMISSION {
        uuid id PK
        string module
        string action
        string resource
        string slug UK
    }

    ROLE_PERMISSION {
        uuid role_id FK
        uuid permission_id FK
    }

    LEAD {
        uuid id PK
        uuid branch_id FK
        uuid assigned_to FK
        string title
        enum status "NEW|CONTACTED|QUALIFIED|LOST|CONVERTED"
        enum source "WEB|REFERRAL|COLD_CALL|WHATSAPP"
        int score
        decimal estimated_value
        timestamp follow_up_at
    }

    OPPORTUNITY {
        uuid id PK
        uuid lead_id FK
        uuid customer_id FK
        enum stage "PROSPECTING|PROPOSAL|NEGOTIATION|CLOSED_WON|CLOSED_LOST"
        decimal amount
        int probability
        timestamp expected_close
    }

    PRODUCT {
        uuid id PK
        string sku UK
        string name
        uuid category_id FK
        enum type "GOODS|SERVICE|RAW_MATERIAL|FINISHED"
        decimal cost_price
        decimal selling_price
        boolean track_batch
        boolean track_serial
        boolean is_active
    }

    STOCK_ITEM {
        uuid id PK
        uuid product_id FK
        uuid warehouse_id FK
        uuid branch_id FK
        decimal quantity
        decimal reserved_qty
        string batch_number
        string serial_number
    }

    EMPLOYEE {
        uuid id PK
        uuid user_id FK
        uuid branch_id FK
        uuid department_id FK
        string employee_code UK
        date joining_date
        enum employment_type "FULL_TIME|PART_TIME|CONTRACT"
        decimal salary
    }

    SERVICE_TICKET {
        uuid id PK
        uuid customer_id FK
        uuid assigned_to FK
        string ticket_number UK
        enum priority "LOW|MEDIUM|HIGH|CRITICAL"
        enum status "OPEN|IN_PROGRESS|ON_HOLD|RESOLVED|CLOSED"
        timestamp sla_deadline
    }

    ASSET {
        uuid id PK
        uuid branch_id FK
        string asset_code UK
        string name
        enum category "VEHICLE|EQUIPMENT|IT|FURNITURE"
        decimal purchase_value
        decimal current_value
        date purchase_date
        enum status "ACTIVE|MAINTENANCE|DISPOSED"
    }

    DOCUMENT {
        uuid id PK
        uuid uploaded_by FK
        string name
        string file_url
        string mime_type
        bigint size_bytes
        date expiry_date
        boolean requires_signature
    }

    NOTIFICATION {
        uuid id PK
        uuid user_id FK
        string title
        string body
        enum channel "IN_APP|PUSH|EMAIL|SMS|WHATSAPP"
        enum status "PENDING|SENT|READ|FAILED"
        jsonb metadata
        timestamp read_at
    }
```

---

## 3. Migration Strategy

### Phase 1: Platform Schema

1. Run `prisma migrate deploy` for `public` schema
2. Seed module catalog, default plans, super admin user

### Phase 2: Tenant Provisioning

```sql
CREATE SCHEMA IF NOT EXISTS tenant_{slug};
SET search_path TO tenant_{slug};
-- Run tenant template migration SQL
INSERT INTO public.tenants (slug, schema_name, ...) VALUES (...);
```

### Phase 3: Tenant Schema Updates

- Maintain `tenant_template/` SQL migrations versioned alongside Prisma
- `TenantMigrationRunner` service iterates all active tenants
- Track per-tenant migration version in `public.tenant_migrations`

### Phase 4: Rollback

- Each migration has a corresponding down script
- Rollback scoped per tenant schema (never cross-tenant)

---

## 4. Indexing Strategy

| Table         | Index                             | Purpose                 |
| ------------- | --------------------------------- | ----------------------- |
| tenants       | slug, schema_name                 | Lookup on every request |
| subscriptions | tenant_id, status, ends_at        | Expiry cron             |
| users         | email, branch_id                  | Login + branch scoping  |
| leads         | assigned_to, status, follow_up_at | CRM pipeline            |
| stock_items   | product_id, warehouse_id          | Inventory queries       |
| audit_logs    | tenant_id, created_at             | Compliance queries      |
| notifications | user_id, status                   | In-app feed             |

---

## 5. Partitioning (Future)

- `audit_logs` — partition by month
- `activity_logs` — partition by month
- `stock_movements` — partition by quarter

---

## 6. Data Encryption

| Field               | Method                         |
| ------------------- | ------------------------------ |
| password_hash       | bcrypt (cost 12)               |
| mfa_secret          | AES-256-GCM                    |
| bank_account_number | AES-256-GCM                    |
| api_keys            | SHA-256 hash (store hash only) |
| S3 objects          | SSE-S3 or SSE-KMS              |
