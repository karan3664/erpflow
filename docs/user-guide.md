# ERPFlow User Guide

End-user and tenant-admin guide for the ERPFlow web app.

---

## Getting started

### New company (first admin)

1. Open **Create workspace** at `/register`.
2. Choose a **workspace slug** (lowercase, numbers, hyphens only) — e.g. `karandigitallabs`.
3. Pick a plan (Free Trial recommended).
4. Complete the **onboarding wizard** at `/onboarding`:
   - Company profile
   - Head office branch
   - Invite teammate (optional)
   - Review modules in your plan
   - Billing (skip or upgrade)

### Sign in

1. Go to `/login`.
2. Enter **workspace slug**, **email**, and **password**.
3. Sidebar shows only modules your **plan** includes and your **role** allows.

---

## Core modules

| Module        | Path                          | Purpose                        |
| ------------- | ----------------------------- | ------------------------------ |
| Dashboard     | `/dashboard`                  | Overview, role, active modules |
| CRM           | `/crm`, `/crm/leads`          | Leads, pipeline                |
| Sales         | `/sales`, `/sales/quotations` | Quotes, orders, invoices       |
| Inventory     | `/inventory`                  | Products, stock                |
| Purchase      | `/purchase`                   | Vendors, POs                   |
| Accounts      | `/accounts`                   | GL, journals, reports          |
| HRMS          | `/hrms`                       | Employees, attendance, leave   |
| Service       | `/service`                    | Tickets, AMC                   |
| Manufacturing | `/manufacturing`              | BOM, production                |
| Projects      | `/projects`                   | Projects, tasks                |
| Documents     | `/documents`                  | File library                   |
| Approvals     | `/workflow`                   | Workflow instances             |
| Analytics     | `/analytics`                  | KPIs, reports                  |
| Helpdesk      | `/helpdesk`                   | Support tickets                |

---

## Settings (tenant admin)

All settings are in the **left sidebar** under Billing, Branding, API, Users, Roles, Branches.

### Users — `/settings/users`

Add team members to your workspace:

1. **Settings → Users → Add team member**
2. Fill email, first name, last name, **role**
3. Use **auto-generate password** (shown after create) or set a password manually
4. Share with the user:
   - Workspace slug (shown on the page)
   - Their email + password
   - Login URL: `/login`

**Manage existing users:**

- Change **role** from the dropdown in the team table
- **Activate / Deactivate** users

### Roles — `/settings/roles`

Create custom roles and control **who sees which modules**:

| Control             | Effect                                    |
| ------------------- | ----------------------------------------- |
| **Show in sidebar** | Enables read permissions → module in menu |
| **Full access**     | All read + write for that module          |
| **Scope**           | Whole company / branch / department only  |

System roles (Client Admin, Branch Manager, Employee, etc.) are read-only.

**Two layers for sidebar visibility:**

1. **Plan** — module must be in your subscription (see Billing)
2. **Role** — user must have permissions for that module

### Billing — `/settings/billing`

- View current plan, trial end date, user/branch limits
- See **modules included in your plan**
- Upgrade via **Stripe** or **Razorpay** (mock checkout works locally)

### Branding — `/settings/branding`

White-label your workspace:

- Brand name, logo URL, primary/secondary colors
- **Custom domain** (e.g. `app.yourcompany.com`):
  1. Add domain
  2. Copy **DNS records** (CNAME + TXT) to your registrar
  3. Wait 5–30 minutes
  4. Click **Verify DNS** → status becomes `ACTIVE`

No separate ERPFlow approval — you verify after DNS is configured.

### API — `/settings/api`

- Generate **API keys** (copy once), rotate, revoke
- Add **webhooks** with URL + events, send test delivery
- View 24h API usage

### Branches — `/settings/branches`

- Add branches (name, code, city)
- Add **departments** per branch
- Used for branch/department-scoped roles

---

## Billing & plans

| Plan (seed)         | Modules (typical)                  |
| ------------------- | ---------------------------------- |
| Trial               | CRM, Sales, Inventory + more (14d) |
| Starter (monthly)   | CRM, Sales, Inventory              |
| Enterprise (yearly) | All modules                        |

Trial: 14 days. Upgrade anytime from **Settings → Billing**.

---

## Mobile

- Install **ERPFlow Mobile** (Expo app in `apps/mobile`)
- Login with tenant slug + credentials
- Geo attendance, leave, offline sync (requires mobile entitlement on plan)

---

## Support

- In-app: **Helpdesk** → `/helpdesk`
- Email: support@erpflow.io
- Docs: [ERPFlow Complete Guide](ERPFlow-Complete-Guide.md)
