# ERPFlow v1.1 — Add-ons & New Features

**Release:** June 2026 · on top of v1.0 (8 phases complete)

This document lists everything added after the initial v1.0 launch — UI, RBAC, and admin workflows.

---

## Summary

| Area             | What's new                                         |
| ---------------- | -------------------------------------------------- |
| **Roles**        | Custom role builder UI + API                       |
| **RBAC + UI**    | Sidebar filtered by plan + role permissions        |
| **Users**        | Full invite flow, role change, activate/deactivate |
| **Branding**     | DNS instructions, verify domain, colors, logo      |
| **API settings** | Keys list, rotate/revoke, webhooks with URL + test |
| **Branches**     | Departments per branch                             |
| **Billing UI**   | Plan modules list, user/branch limits              |
| **Onboarding**   | Real teammate invite on team step                  |
| **Data tables**  | Module pages use `DataTable` instead of raw JSON   |
| **Session**      | `/users/me` refreshes permissions on load          |

---

## 1. Custom Roles (`/settings/roles`)

**API**

- `GET /api/v1/roles` — list roles with permissions
- `GET /api/v1/roles/permissions` — all assignable permissions
- `POST /api/v1/roles` — create custom role
- `PATCH /api/v1/roles/:id` — update name, scope, permissions
- `DELETE /api/v1/roles/:id` — delete (if not system, no users assigned)

**UI**

- Module-based permission picker
- **Show in sidebar** = read permissions for module
- **Full access** = read + write for module
- System roles protected (view only)

**Shared package**

- `packages/shared/src/constants/navigation.ts` — nav ↔ module ↔ permission mapping
- `packages/shared/src/role-modules.ts` — permission grouping helpers

---

## 2. Role-linked sidebar

Sidebar items show only when:

```
Tenant plan includes module  AND  User role has that module's permissions
```

- Unauthorized direct URLs redirect to dashboard with message
- Settings items gated separately (e.g. Roles needs `admin:write:users`)

---

## 3. Users (`/settings/users`)

**API**

- `POST /api/v1/users/invite` — create user (optional password; auto-generates if omitted)
- `PATCH /api/v1/users/:id` — change `roleId` or `status` (ACTIVE / INACTIVE)

**UI**

- Workspace slug displayed for sharing
- Auto-generate or manual password
- Inline role change + activate/deactivate

---

## 4. White-label domains (`/settings/branding`)

**API**

- `POST /api/v1/branding/domains` — add domain (status `PENDING`, DNS records returned)
- `PATCH /api/v1/branding/domains/:id/verify` — mark `ACTIVE` after DNS setup
- `DELETE /api/v1/branding/domains/:id` — remove domain

**UI**

- Logo URL, primary/secondary colors
- DNS table with copy buttons
- Verify + Remove buttons
- Status badges (PENDING / ACTIVE)

---

## 5. API management (`/settings/api`)

- Usage dashboard (24h requests, errors, success rate)
- API keys: generate, list, rotate, revoke
- Webhooks: custom URL, event selection, send test

---

## 6. Branches (`/settings/branches`)

- Create branch (respects plan branch limit)
- Add departments to a branch
- List departments and user counts per branch

---

## 7. Billing (`/settings/billing`)

- User and branch limits from plan
- Chips showing all modules in current subscription
- Note linking plan modules vs role permissions

---

## 8. Onboarding team step

- Email + first/last name
- Creates real user via `UsersService` (Employee role default)
- Returns temporary password when auto-generated

---

## Module catalog (subscription add-ons)

Modules are bundled by **plan**, not sold individually in UI yet (à la carte picker = roadmap).

| Code          | Name              | In trial? | Starter? |
| ------------- | ----------------- | --------- | -------- |
| CRM           | CRM               | ✅        | ✅       |
| SALES         | Sales             | ✅        | ✅       |
| INVENTORY     | Inventory         | ✅        | ✅       |
| PURCHASE      | Purchase          | ✅        | ❌       |
| ACCOUNTS      | Accounts          | ✅        | ❌       |
| HRMS          | HRMS              | ✅        | ❌       |
| PAYROLL       | Payroll           | ✅        | ❌       |
| SERVICE       | Service           | ✅        | ❌       |
| MANUFACTURING | Manufacturing     | ✅        | ❌       |
| PROJECTS      | Projects          | ✅        | ❌       |
| DOCUMENTS     | Documents         | ✅        | ❌       |
| WORKFLOW      | Workflow          | ✅        | ❌       |
| REPORTS       | Analytics/Reports | ✅        | ❌       |
| HELPDESK      | Helpdesk          | ✅        | ❌       |
| API           | API Management    | ✅        | ❌       |

**Enterprise / lifetime** plans include all modules.

---

## Post v1.1 roadmap

| Item                         | Status          |
| ---------------------------- | --------------- |
| Per-module à la carte picker | Planned         |
| Email invite (SMTP)          | Planned         |
| Real DNS lookup on verify    | Planned         |
| Production VPS deploy        | Scripts ready   |
| Live Stripe/Razorpay         | Env keys needed |

---

## Test status (June 2026)

| Suite                     | Result                                     |
| ------------------------- | ------------------------------------------ |
| Phase 1–6, 8              | All pass                                   |
| Phase 7                   | 11/12 (missing deploy workflow file check) |
| Smoke (`smoke-all-pages`) | 20+ API routes incl. roles                 |

Run:

```bash
pnpm test:phase1   # … through test:phase8
node scripts/smoke-all-pages.mjs
```
