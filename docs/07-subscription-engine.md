# Subscription Engine

# Nexera Platform

## Architecture

The subscription engine is the billing and access control backbone. It manages plan definitions, tenant subscriptions, module entitlements, usage limits, and payment processing.

```mermaid
flowchart TB
    PLAN[Plan Catalog] --> SUB[Subscription]
    MOD[Module Catalog] --> SUB
    SUB --> ENT[Entitlement Checker]
    SUB --> BILL[Billing Service]
    BILL --> STRIPE[Stripe]
    BILL --> RAZOR[Razorpay]
    CRON[Expiry Cron Job] --> SUB
    CRON --> NOTIF[Notification Worker]
    ENT --> GUARD[ModuleEntitlementGuard]
    ENT --> LIMIT[Usage Limit Checker]
```

## Plan Types

| Plan               | Billing     | Trial    | Target               |
| ------------------ | ----------- | -------- | -------------------- |
| Starter Trial      | 14-day free | Yes      | Evaluation           |
| Starter Monthly    | Monthly     | No       | Small business       |
| Business Quarterly | Quarterly   | No       | Growing companies    |
| Enterprise Yearly  | Yearly      | No       | Large organizations  |
| Full ERP Suite     | Any cycle   | Optional | All modules included |

## Pricing Dimensions

```typescript
interface PlanPricing {
  basePrice: number; // Platform fee
  perUserPrice: number; // Additional users beyond base
  perBranchPrice: number; // Additional branches
  perGbStoragePrice: number; // Storage overage
  modulePrices: Record<ModuleCode, number>; // Individual module add-ons
}
```

## Limit Enforcement

| Limit         | Check Point        | Action on Exceed          |
| ------------- | ------------------ | ------------------------- |
| Users         | User invite/create | 403 USER_LIMIT_REACHED    |
| Branches      | Branch create      | 403 BRANCH_LIMIT_REACHED  |
| Storage       | File upload        | 403 STORAGE_LIMIT_REACHED |
| API calls     | Rate limiter       | 429 RATE_LIMIT_EXCEEDED   |
| Mobile access | Mobile login       | 403 MOBILE_NOT_ENTITLED   |
| API access    | API key create     | 403 API_NOT_ENTITLED      |

## Subscription Actions

### Upgrade

1. Validate new plan exists and is active
2. Calculate proration credit from current plan
3. Cancel current subscription (status: CANCELLED)
4. Create new subscription (status: ACTIVE)
5. Activate new module entitlements
6. Generate prorated invoice
7. Invalidate entitlement cache

### Downgrade

1. Schedule downgrade at end of current billing period
2. Notify tenant admin
3. On period end: swap plans, deactivate excess modules
4. Enforce reduced limits (soft-block excess users/branches)

### Cancellation

1. Set `autoRenew = false`
2. Status remains ACTIVE until `endsAt`
3. Send cancellation confirmation
4. On expiry: status → EXPIRED, tenant status → EXPIRED

### Auto-Renewal

1. BullMQ job runs daily at 00:00 UTC
2. Find subscriptions expiring in 3 days with `autoRenew = true`
3. Charge via Stripe/Razorpay
4. On success: extend `endsAt`, generate invoice
5. On failure: status → PAST_DUE, send notification

## Expiry Processing

Cron job (every 5 minutes):

```
1. Find subscriptions where endsAt <= now AND status IN (TRIAL, ACTIVE, PAST_DUE)
2. Update subscription status → EXPIRED
3. Update tenant status → EXPIRED
4. Invalidate all tenant sessions in Redis
5. Queue notification: subscription.expired
6. Queue notification: admin renewal reminder
```

## Renewal Notifications

| Days Before Expiry | Channel              | Recipient    |
| ------------------ | -------------------- | ------------ |
| 7                  | Email + In-App       | Client Admin |
| 3                  | Email + In-App + SMS | Client Admin |
| 1                  | Email + In-App + SMS | Client Admin |
| 0 (expired)        | Email + In-App       | All admins   |

## Webhook Handlers

### Stripe Events

- `invoice.payment_succeeded` → extend subscription, mark invoice paid
- `invoice.payment_failed` → status PAST_DUE, notify admin
- `customer.subscription.deleted` → status CANCELLED
- `customer.subscription.updated` → sync plan changes

### Razorpay Events

- `subscription.charged` → extend subscription
- `subscription.cancelled` → status CANCELLED
- `payment.failed` → status PAST_DUE

All webhook handlers are **idempotent** — duplicate events are safely ignored via external ID tracking.

## Implementation Files

- `apps/api/src/modules/subscription/subscription.service.ts`
- `apps/api/src/modules/subscription/billing.service.ts`
- `apps/api/src/common/guards/module-entitlement.guard.ts`
- `packages/database/prisma/schema.prisma` — Plan, Subscription models
