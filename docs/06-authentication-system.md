# Authentication System

# Nexera Platform

## Overview

JWT-based authentication with refresh token rotation, optional MFA (TOTP), OTP login, and session management. Platform users (Super Admin) authenticate against `public.platform_users`; tenant users authenticate against their tenant schema.

## Token Strategy

| Token              | Lifetime | Storage                      | Purpose               |
| ------------------ | -------- | ---------------------------- | --------------------- |
| Access Token       | 15 min   | Memory / short-lived cookie  | API authorization     |
| Refresh Token      | 7 days   | HttpOnly cookie + DB session | Token renewal         |
| MFA Token          | 5 min    | Response body                | Intermediate MFA step |
| Reset Token        | 1 hour   | Hashed in DB                 | Password reset        |
| Email Verify Token | 24 hours | Hashed in DB                 | Email verification    |

## Login Flows

### 1. Standard Login

```
Client → POST /auth/login { email, password, tenantSlug }
       → Validate tenant exists & active
       → Check subscription status
       → Verify credentials in tenant schema
       → If MFA enabled → return mfaToken
       → Else → return accessToken + refreshToken
```

### 2. OTP Login

```
Client → POST /auth/otp/request { email, tenantSlug, channel: 'email'|'sms' }
       → Generate 6-digit OTP, store in Redis (5 min TTL)
       → Send via email/SMS
Client → POST /auth/otp/verify { email, otp, tenantSlug }
       → Verify OTP from Redis
       → Return tokens
```

### 3. MFA Verification

```
Client → POST /auth/mfa/verify { mfaToken, code }
       → Verify TOTP with speakeasy
       → Return full tokens
```

## Password Security

- Hashing: bcrypt, cost factor 12
- Minimum length: 8 characters
- Reset flow: crypto-random token, single use, 1-hour expiry
- Password history: last 5 passwords stored as hashes (prevent reuse)

## Session Management

- Each login creates a `user_sessions` record with refresh token hash
- `GET /auth/sessions` lists active sessions with device info
- `DELETE /auth/sessions/:id` revokes a specific session
- Logout invalidates refresh token in DB and Redis blacklist

## RBAC Integration

JWT payload includes:

```json
{
  "sub": "user-uuid",
  "email": "user@tenant.com",
  "tenantId": "tenant-uuid",
  "role": "client-admin",
  "type": "access"
}
```

Permissions resolved server-side per request (cached in Redis for 2 min).

## Guards Chain

```
Request → TenantMiddleware → JwtAuthGuard → SubscriptionGuard → ModuleEntitlementGuard → RbacGuard → Controller
```

## Super Admin Impersonation

```
POST /platform/tenants/:id/impersonate
→ Creates short-lived impersonation token (15 min)
→ Audit log: IMPERSONATE_START
→ All actions tagged with impersonatedBy in audit
→ DELETE /auth/impersonate/end → ends session
```

## Device Restrictions

- Tenant settings can whitelist IP ranges
- Mobile devices registered with device fingerprint
- Unknown device triggers email alert

## Implementation Files

- `apps/api/src/modules/auth/auth.service.ts` — Core auth logic
- `apps/api/src/modules/auth/strategies/jwt.strategy.ts` — Passport JWT
- `apps/api/src/common/guards/rbac.guard.ts` — Permission enforcement
- `apps/api/src/modules/tenant/tenant.middleware.ts` — Tenant resolution
