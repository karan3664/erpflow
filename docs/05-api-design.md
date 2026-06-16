# API Design Specification

# Nexera Platform REST API v1

**Base URL:** `https://api.nexera.io/api/v1`  
**Documentation:** Swagger at `/api/docs`  
**Authentication:** Bearer JWT (`Authorization: Bearer <access_token>`)

---

## 1. Conventions

### Request Headers

| Header            | Required | Description                 |
| ----------------- | -------- | --------------------------- |
| `Authorization`   | Yes\*    | Bearer access token         |
| `X-Tenant-Slug`   | Yes\*    | Tenant identifier (web/API) |
| `X-Request-ID`    | No       | Correlation ID for tracing  |
| `Accept-Language` | No       | Locale (default: en)        |

\*Not required for public auth endpoints

### Response Envelope

```json
{
  "success": true,
  "data": {},
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 150,
    "totalPages": 8
  },
  "timestamp": "2026-06-16T10:00:00.000Z"
}
```

### Error Envelope

```json
{
  "success": false,
  "error": {
    "code": "SUBSCRIPTION_EXPIRED",
    "message": "Your subscription has expired. Please renew to continue.",
    "details": []
  },
  "timestamp": "2026-06-16T10:00:00.000Z"
}
```

### Pagination

- Query: `?page=1&limit=20`
- Max limit: 100
- Default limit: 20

### Filtering & Search

- Filter: `?status=ACTIVE&branchId=uuid`
- Search: `?search=keyword`
- Sort: `?sortBy=createdAt&sortOrder=desc`

### Rate Limiting

- Standard: 100 req/min per tenant
- API tier: 1000 req/min (subscription-gated)
- Headers: `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset`

---

## 2. Authentication Endpoints

| Method | Path                    | Description             | Auth          |
| ------ | ----------------------- | ----------------------- | ------------- |
| POST   | `/auth/register`        | Register tenant + admin | Public        |
| POST   | `/auth/login`           | Email/password login    | Public        |
| POST   | `/auth/otp/request`     | Request OTP             | Public        |
| POST   | `/auth/otp/verify`      | Verify OTP login        | Public        |
| POST   | `/auth/refresh`         | Refresh access token    | Refresh token |
| POST   | `/auth/logout`          | Invalidate session      | Bearer        |
| POST   | `/auth/forgot-password` | Send reset email        | Public        |
| POST   | `/auth/reset-password`  | Reset with token        | Public        |
| POST   | `/auth/verify-email`    | Verify email token      | Public        |
| POST   | `/auth/verify-phone`    | Verify phone OTP        | Bearer        |
| POST   | `/auth/mfa/setup`       | Enable MFA              | Bearer        |
| POST   | `/auth/mfa/verify`      | Verify MFA code         | MFA token     |
| GET    | `/auth/sessions`        | List active sessions    | Bearer        |
| DELETE | `/auth/sessions/:id`    | Revoke session          | Bearer        |

### POST `/auth/login`

```json
// Request
{
  "email": "admin@acme.com",
  "password": "securePassword123",
  "tenantSlug": "acme"
}

// Response 200
{
  "success": true,
  "data": {
    "accessToken": "eyJ...",
    "refreshToken": "eyJ...",
    "expiresIn": 900,
    "user": {
      "id": "uuid",
      "email": "admin@acme.com",
      "firstName": "John",
      "lastName": "Doe",
      "role": "CLIENT_ADMIN",
      "permissions": ["crm:read", "crm:write"]
    },
    "tenant": {
      "id": "uuid",
      "slug": "acme",
      "name": "Acme Corp",
      "modules": ["CRM", "SALES", "INVENTORY"]
    }
  }
}
```

---

## 3. Super Admin Endpoints (Platform)

| Method | Path                                | Description         |
| ------ | ----------------------------------- | ------------------- |
| GET    | `/platform/dashboard`               | Platform KPIs       |
| GET    | `/platform/tenants`                 | List all tenants    |
| POST   | `/platform/tenants`                 | Create tenant       |
| GET    | `/platform/tenants/:id`             | Tenant details      |
| PATCH  | `/platform/tenants/:id/suspend`     | Suspend tenant      |
| PATCH  | `/platform/tenants/:id/activate`    | Activate tenant     |
| POST   | `/platform/tenants/:id/impersonate` | Impersonation token |
| GET    | `/platform/plans`                   | List plans          |
| POST   | `/platform/plans`                   | Create plan         |
| PATCH  | `/platform/plans/:id`               | Update plan         |
| GET    | `/platform/modules`                 | Module catalog      |
| GET    | `/platform/revenue`                 | Revenue analytics   |
| GET    | `/platform/health`                  | System health       |
| GET    | `/platform/audit-logs`              | Platform audit logs |

---

## 4. Tenant Management

| Method | Path                           | Description          |
| ------ | ------------------------------ | -------------------- |
| GET    | `/tenant/settings`             | Get tenant settings  |
| PATCH  | `/tenant/settings`             | Update settings      |
| GET    | `/tenant/branding`             | Get branding         |
| PATCH  | `/tenant/branding`             | Update white-label   |
| GET    | `/tenant/subscription`         | Current subscription |
| POST   | `/tenant/subscription/upgrade` | Upgrade plan         |
| POST   | `/tenant/subscription/cancel`  | Cancel subscription  |
| GET    | `/tenant/usage`                | Usage metrics        |

---

## 5. Organization Structure

| Method           | Path            | Description        |
| ---------------- | --------------- | ------------------ |
| GET/POST         | `/branches`     | Branch CRUD        |
| GET/PATCH/DELETE | `/branches/:id` | Branch detail      |
| GET/POST         | `/departments`  | Department CRUD    |
| GET/POST         | `/users`        | User management    |
| POST             | `/users/invite` | Invite user        |
| GET/PATCH        | `/users/:id`    | User detail        |
| GET/POST         | `/roles`        | Role management    |
| GET              | `/permissions`  | Permission catalog |

---

## 6. CRM Module

| Method           | Path                           | Description            |
| ---------------- | ------------------------------ | ---------------------- |
| GET/POST         | `/crm/leads`                   | Lead CRUD              |
| GET/PATCH/DELETE | `/crm/leads/:id`               | Lead detail            |
| POST             | `/crm/leads/:id/assign`        | Assign lead            |
| POST             | `/crm/leads/:id/convert`       | Convert to opportunity |
| GET/POST         | `/crm/opportunities`           | Opportunities          |
| PATCH            | `/crm/opportunities/:id/stage` | Update pipeline stage  |
| GET/POST         | `/crm/follow-ups`              | Follow-ups             |
| GET/POST         | `/crm/meetings`                | Meetings               |
| GET/POST         | `/crm/tasks`                   | Tasks                  |
| GET/POST         | `/crm/notes`                   | Notes                  |
| GET/POST         | `/crm/calls`                   | Call logs              |
| GET              | `/crm/pipeline`                | Pipeline summary       |

---

## 7. Sales Module

| Method   | Path                          | Description    |
| -------- | ----------------------------- | -------------- |
| GET/POST | `/sales/quotations`           | Quotations     |
| GET/POST | `/sales/orders`               | Sales orders   |
| GET/POST | `/sales/invoices`             | Invoices       |
| POST     | `/sales/invoices/:id/payment` | Record payment |
| GET/POST | `/sales/customers`            | Customers      |
| GET/POST | `/sales/pos/transactions`     | POS            |
| GET      | `/sales/targets`              | Sales targets  |
| GET      | `/sales/commissions`          | Commissions    |

---

## 8. Inventory Module

| Method   | Path                       | Description      |
| -------- | -------------------------- | ---------------- |
| GET/POST | `/inventory/products`      | Products         |
| GET/POST | `/inventory/categories`    | Categories       |
| GET/POST | `/inventory/warehouses`    | Warehouses       |
| GET      | `/inventory/stock`         | Stock levels     |
| POST     | `/inventory/transfers`     | Stock transfer   |
| POST     | `/inventory/adjustments`   | Stock adjustment |
| POST     | `/inventory/audit`         | Stock audit      |
| GET      | `/inventory/barcode/:code` | Barcode lookup   |

---

## 9. HRMS Module

| Method   | Path                         | Description      |
| -------- | ---------------------------- | ---------------- |
| GET/POST | `/hrms/employees`            | Employees        |
| GET/POST | `/hrms/attendance`           | Attendance       |
| POST     | `/hrms/attendance/check-in`  | Geo check-in     |
| POST     | `/hrms/attendance/check-out` | Check-out        |
| GET/POST | `/hrms/leave`                | Leave requests   |
| PATCH    | `/hrms/leave/:id/approve`    | Approve leave    |
| GET/POST | `/hrms/shifts`               | Shift management |

---

## 10. Webhook Endpoints

| Method | Path                 | Description     |
| ------ | -------------------- | --------------- |
| POST   | `/webhooks/stripe`   | Stripe events   |
| POST   | `/webhooks/razorpay` | Razorpay events |

---

## 11. Error Codes

| Code                    | HTTP | Description                |
| ----------------------- | ---- | -------------------------- |
| `UNAUTHORIZED`          | 401  | Invalid or expired token   |
| `FORBIDDEN`             | 403  | Insufficient permissions   |
| `TENANT_NOT_FOUND`      | 404  | Invalid tenant slug        |
| `SUBSCRIPTION_EXPIRED`  | 402  | Subscription inactive      |
| `MODULE_NOT_ENTITLED`   | 403  | Module not in subscription |
| `USER_LIMIT_REACHED`    | 403  | Max users exceeded         |
| `BRANCH_LIMIT_REACHED`  | 403  | Max branches exceeded      |
| `STORAGE_LIMIT_REACHED` | 403  | Storage quota exceeded     |
| `VALIDATION_ERROR`      | 422  | Invalid input              |
| `RATE_LIMIT_EXCEEDED`   | 429  | Too many requests          |

---

## 12. API Versioning

- Current: `v1`
- Header: `Accept: application/vnd.nexera.v1+json` (optional)
- Deprecation: `Sunset` and `Deprecation` headers on deprecated endpoints
