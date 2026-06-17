# ERPFlow Complete Guide (A to Z)

**Enterprise Multi-Tenant SaaS ERP + CRM**  
Version 1.0.0 · Karan Digital Labs

This guide covers: local setup, using the product, selling SaaS, Hostinger VPS, production deploy, Firebase (push), mobile builds, billing, and operations.

---

## Table of Contents

1. [What is ERPFlow?](#1-what-is-erpflow)
2. [Architecture Overview](#2-architecture-overview)
3. [Prerequisites](#3-prerequisites)
4. [Local Setup — Step by Step](#4-local-setup--step-by-step)
5. [Running All Services](#5-running-all-services)
6. [Database & Seed Data](#6-database--seed-data)
7. [Using the Product (Tenant Admin)](#7-using-the-product-tenant-admin)
8. [Super Admin Panel](#8-super-admin-panel)
9. [Onboarding New Customers](#9-onboarding-new-customers)
10. [Selling ERPFlow (SaaS Playbook)](#10-selling-erpflow-saas-playbook)
11. [Billing — Stripe & Razorpay](#11-billing--stripe--razorpay)
12. [Hostinger VPS — Initial Setup](#12-hostinger-vps--initial-setup)
13. [Production Deployment](#13-production-deployment)
14. [Cloudflare + SSL + Domains](#14-cloudflare--ssl--domains)
15. [Firebase Setup (Mobile Push)](#15-firebase-setup-mobile-push)
16. [Mobile App — Build & Release](#16-mobile-app--build--release)
17. [API, SDK & Integrations](#17-api-sdk--integrations)
18. [Testing & Quality](#18-testing--quality)
19. [Monitoring & Backups](#19-monitoring--backups)
20. [Troubleshooting](#20-troubleshooting)
21. [What's Done vs Pending](#21-whats-done-vs-pending)

---

## 1. What is ERPFlow?

ERPFlow is a multi-tenant SaaS platform for Indian SMBs:

- **CRM & Sales** — leads, pipeline, quotations, invoices, POS
- **Inventory & Purchase** — stock, vendors, PO, GRN
- **Accounts** — GL, journals, AR/AP, bank reconciliation
- **HRMS** — attendance, leave, payroll
- **Service & Manufacturing** — tickets, BOM, production
- **Mobile app** — field staff, geo attendance, offline sync
- **Analytics, API, white-label** — reports, API keys, custom branding

**Repository:** `nexera-platform`  
**Monorepo apps:** `api`, `web`, `admin`, `mobile`, `worker`

---

## 2. Architecture Overview

```
                    ┌─────────────┐
                    │  Cloudflare │
                    └──────┬──────┘
                           │
              ┌────────────┴────────────┐
              │   Hostinger VPS         │
              │   Nginx (SSL)           │
              ├─────────┬───────────────┤
              │  web    │  admin        │  Next.js :3000 / :3001
              │  api    │  worker       │  NestJS :4000
              ├─────────┴───────────────┤
              │  PostgreSQL  │  Redis   │
              └──────────────────────────┘
                           │
                    Mobile App (Expo)
```

| URL (production)           | Service            |
| -------------------------- | ------------------ |
| `https://app.erpflow.io`   | Tenant web app     |
| `https://admin.erpflow.io` | Super Admin        |
| `https://api.erpflow.io`   | REST API + Swagger |

---

## 3. Prerequisites

| Tool                       | Version  |
| -------------------------- | -------- |
| Node.js                    | 20+      |
| pnpm                       | 9+       |
| Docker Desktop             | Latest   |
| Git                        | Latest   |
| (Mobile) Expo CLI / EAS    | Optional |
| (Production) Hostinger VPS | 4GB+ RAM |

---

## 4. Local Setup — Step by Step

### Step 1 — Clone the repository

```bash
git clone <your-repo-url> nexera-platform
cd nexera-platform
```

### Step 2 — Install dependencies

```bash
pnpm install
```

### Step 3 — Start infrastructure (Postgres + Redis)

```bash
pnpm docker:up
```

- PostgreSQL: `localhost:5433` (user/pass/db: `nexera`)
- Redis: `localhost:6380`

### Step 4 — Environment variables

Create `packages/database/.env` (or root `.env`):

```env
DATABASE_URL=postgresql://nexera:nexera@localhost:5433/nexera?schema=public
```

Create `apps/api/.env`:

```env
DATABASE_URL=postgresql://nexera:nexera@localhost:5433/nexera?schema=public
REDIS_URL=redis://localhost:6380
JWT_SECRET=dev-secret-change-in-production-min-32-chars
JWT_REFRESH_SECRET=dev-refresh-secret-change-in-production
PORT=4000
STORAGE_DRIVER=local
UPLOAD_DIR=./uploads
```

Create `apps/web/.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:4000/api/v1
```

Create `apps/admin/.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:4000/api/v1
```

### Step 5 — Database migrate & seed

```bash
pnpm db:generate
pnpm db:migrate
pnpm db:seed
```

### Step 6 — Build API

```bash
cd apps/api && pnpm run build
```

---

## 5. Running All Services

Open **separate terminals**:

| Service | Command                                          | URL                            |
| ------- | ------------------------------------------------ | ------------------------------ |
| API     | `cd apps/api && node dist/main.js`               | http://localhost:4000/api/v1   |
| Swagger | —                                                | http://localhost:4000/api/docs |
| Web     | `cd apps/web && pnpm dev`                        | http://localhost:3000          |
| Admin   | `cd apps/admin && pnpm dev`                      | http://localhost:3001          |
| Worker  | `cd apps/worker && pnpm run build && pnpm start` | (background health monitor)    |
| Mobile  | `cd apps/mobile && pnpm dev`                     | Expo dev tools                 |

**Or use Turbo (all dev servers):**

```bash
pnpm dev
```

---

## 6. Database & Seed Data

### Useful commands

```bash
pnpm db:studio      # Prisma Studio GUI
pnpm db:seed        # Re-seed plans, super admin, pilots
```

### Seeded accounts

| Role         | Email                     | Password       |
| ------------ | ------------------------- | -------------- |
| Super Admin  | admin@erpflow.io          | SuperAdmin@123 |
| Pilot tenant | admin@pilot-textiles.test | Pilot@123      |

Pilot slugs: `pilot-textiles`, `pilot-auto`, `pilot-foods`

---

## 7. Using the Product (Tenant Admin)

### 7.1 Register a new workspace

1. Open http://localhost:3000/register
2. Enter company name, workspace slug, admin email, password
3. Choose **Free Trial** plan
4. Complete **onboarding wizard** at `/onboarding`:
   - Company profile
   - Head office branch
   - Invite team (optional)
   - Review modules
   - Billing (skip or upgrade)

### 7.2 Daily modules

| Module        | Path                                  | Main actions                            |
| ------------- | ------------------------------------- | --------------------------------------- |
| Dashboard     | `/dashboard`                          | Overview                                |
| CRM           | `/crm`, `/crm/leads`, `/crm/pipeline` | Leads, opportunities                    |
| Sales         | `/sales`, `/sales/quotations`         | Quotes, orders, invoices                |
| Inventory     | `/inventory`                          | Products, stock                         |
| Purchase      | `/purchase`                           | Vendors, POs                            |
| Accounts      | `/accounts`                           | Journals, reports                       |
| HRMS          | `/hrms`                               | Employees, attendance                   |
| Service       | `/service`                            | Tickets, AMC                            |
| Manufacturing | `/manufacturing`                      | BOM, production                         |
| Documents     | `/documents`                          | Upload, e-sign                          |
| Workflow      | `/workflow`                           | Approvals                               |
| Analytics     | `/analytics`                          | KPIs, reports                           |
| Helpdesk      | `/helpdesk`                           | Support tickets                         |
| Settings      | `/settings/*`                         | Users, branches, billing, API, branding |

### 7.3 Settings

| Page         | Path                 | Features                                                      |
| ------------ | -------------------- | ------------------------------------------------------------- |
| **Users**    | `/settings/users`    | Invite team, role assign, activate/deactivate, workspace slug |
| **Roles**    | `/settings/roles`    | Custom roles, module permissions, sidebar visibility          |
| **Branches** | `/settings/branches` | Branches + departments                                        |
| **Billing**  | `/settings/billing`  | Plan, limits, modules list, Stripe/Razorpay upgrade           |
| **Branding** | `/settings/branding` | Logo, colors, custom domain DNS + verify                      |
| **API**      | `/settings/api`      | API keys, webhooks, usage                                     |

See [ADDONS-v1.1.md](ADDONS-v1.1.md) for RBAC and role-module linking details.

### 7.4 Who sees which modules?

Two checks apply:

1. **Subscription plan** — tenant must have the module (Billing page shows list).
2. **User role** — role must include read permissions for that module (Roles page).

Sidebar and direct URLs respect both. Client Admin has full access (`*` permission).

---

## 8. Super Admin Panel

1. Open http://localhost:3001/login
2. Login: `admin@erpflow.io` / `SuperAdmin@123`
3. Dashboard shows: tenant count, MRR/ARR, **live server health**, tenant list
4. Suspend/activate tenants via platform API

---

## 9. Onboarding New Customers

**Self-serve flow:**

1. Customer visits landing page → **Start free trial**
2. Registers → onboarding wizard → dashboard
3. 14-day trial (configurable in plan seed)
4. Upgrade via Billing (Stripe international / Razorpay India)

**Manual pilot onboarding:**

1. Create tenant via register API or Super Admin
2. Assign plan in database or billing checkout
3. Share credentials + workspace slug
4. Schedule training on CRM → Sales → Inventory flow

---

## 10. Selling ERPFlow (SaaS Playbook)

### Target customers

- Textiles & manufacturing (multi-branch)
- Auto components distributors
- FMCG / wholesale

### Pricing (seed defaults)

| Plan               | Price        | Users | Branches |
| ------------------ | ------------ | ----- | -------- |
| Free Trial         | ₹0 / 14 days | 5     | 1        |
| Starter Monthly    | ₹2,999/mo    | 10    | 2        |
| Business Quarterly | ₹7,999/qtr   | 50    | 10       |
| Enterprise Yearly  | ₹29,999/yr   | 500   | 100      |

### Sales process

1. **Demo** — pilot tenant or fresh trial
2. **Discovery** — modules needed (CRM only vs full ERP)
3. **Proposal** — plan + per-module value
4. **Pilot** — 2–4 weeks on trial
5. **Close** — Razorpay (India) or Stripe (international)
6. **Onboarding** — wizard + 1-day training
7. **Support** — helpdesk + `docs/support-runbook.md`

### Marketing assets

- Landing page: `/` on web app
- Store listing: `apps/mobile/store-listing.json`
- Changelog: `CHANGELOG.md`

---

## 11. Billing — Stripe & Razorpay

### Development (mock mode)

No API keys needed. Checkout returns `mock://` URLs; payment completes via mock endpoint.

### Production

Set in `infrastructure/docker/.env.production`:

```env
STRIPE_SECRET_KEY=sk_live_...
STRIPE_DEFAULT_PRICE_ID=price_...
RAZORPAY_KEY_ID=rzp_live_...
RAZORPAY_KEY_SECRET=...
```

### Webhooks (production URLs)

| Provider | Endpoint                                          |
| -------- | ------------------------------------------------- |
| Stripe   | `https://api.erpflow.io/api/v1/webhooks/stripe`   |
| Razorpay | `https://api.erpflow.io/api/v1/webhooks/razorpay` |

Configure these in Stripe Dashboard / Razorpay Dashboard.

---

## 12. Hostinger VPS — Initial Setup

### Recommended VPS

| Spec | Minimum                | Recommended  |
| ---- | ---------------------- | ------------ |
| RAM  | 4 GB                   | 8 GB         |
| CPU  | 2 vCPU                 | 4 vCPU       |
| OS   | Ubuntu 22.04/24.04 LTS | Ubuntu 24.04 |

### Step 1 — SSH into VPS

```bash
ssh root@YOUR_VPS_IP
```

### Step 2 — System packages

```bash
apt update && apt upgrade -y
apt install -y docker.io docker-compose-plugin nginx certbot \
  python3-certbot-nginx ufw git curl
ufw allow 22,80,443/tcp && ufw enable
```

### Step 3 — Clone project

```bash
git clone <repo> /opt/erpflow
cd /opt/erpflow
```

### Step 4 — Production environment

```bash
cp infrastructure/docker/.env.production.example infrastructure/docker/.env.production
nano infrastructure/docker/.env.production
```

Fill: `POSTGRES_PASSWORD`, `JWT_SECRET`, `JWT_REFRESH_SECRET`, `FIELD_ENCRYPTION_KEY`, domains, optional R2 keys.

Generate secrets:

```bash
openssl rand -base64 32
```

---

## 13. Production Deployment

### Option A — Docker Compose (recommended)

```bash
cd /opt/erpflow
bash infrastructure/scripts/deploy.sh
```

This builds images, runs migrations, starts services, runs smoke tests.

### Option B — Manual compose

```bash
docker compose -f infrastructure/docker/docker-compose.prod.yml \
  --env-file infrastructure/docker/.env.production up -d --build
```

### Option C — PM2 (without Docker for Node apps)

```bash
pnpm build
pm2 start ecosystem.config.js --env production
```

### Rollback

```bash
bash infrastructure/scripts/rollback.sh <previous-image-tag>
```

### Post-deploy smoke test

```bash
node infrastructure/scripts/smoke-test.mjs https://api.erpflow.io/api/v1
```

---

## 14. Cloudflare + SSL + Domains

### DNS records (Cloudflare)

| Type  | Name  | Value                               |
| ----- | ----- | ----------------------------------- |
| A     | app   | VPS IP                              |
| A     | admin | VPS IP                              |
| A     | api   | VPS IP                              |
| CNAME | \*    | app.erpflow.io (optional wildcards) |

### SSL with Certbot

```bash
bash infrastructure/scripts/certbot-init.sh
```

Auto-renewal cron:

```bash
0 3 * * * /opt/erpflow/infrastructure/scripts/ssl-renew.sh
```

### Cloudflare R2 (file uploads)

```env
STORAGE_DRIVER=r2
R2_ENDPOINT=https://<account_id>.r2.cloudflarestorage.com
R2_ACCESS_KEY_ID=...
R2_SECRET_ACCESS_KEY=...
R2_BUCKET=erpflow-uploads
R2_PUBLIC_URL=https://cdn.erpflow.io
```

---

## 15. Firebase Setup (Mobile Push)

> **Note:** Firebase is **not pre-configured** in the repo. Mobile uses `expo-notifications`, which supports FCM via Firebase.

### Step 1 — Create Firebase project

1. Go to https://console.firebase.google.com
2. Create project **ERPFlow Mobile**
3. Add Android app — package: `io.erpflow.mobile`
4. Add iOS app — bundle: `io.erpflow.mobile`

### Step 2 — Download config files

- Android: `google-services.json` → `apps/mobile/`
- iOS: `GoogleService-Info.plist` → `apps/mobile/`

### Step 3 — Update `app.json`

```json
{
  "expo": {
    "android": {
      "googleServicesFile": "./google-services.json"
    },
    "ios": {
      "googleServicesFile": "./GoogleService-Info.plist"
    }
  }
}
```

### Step 4 — EAS credentials

```bash
cd apps/mobile
npx eas credentials
```

Upload FCM server key / APNs key for push in production.

### Step 5 — API stores push tokens

Mobile registers token via `POST /mobile/devices` — ensure API is reachable from device.

---

## 16. Mobile App — Build & Release

### Development

```bash
cd apps/mobile
pnpm install
pnpm dev
# Scan QR with Expo Go (limited native features)
```

Set API URL in mobile config (see `apps/mobile` env or constants).

### Production build with EAS

```bash
npm install -g eas-cli
eas login
cd apps/mobile
eas build:configure
eas build --platform android
eas build --platform ios
```

### Store submission

- Metadata: `apps/mobile/store-listing.json`
- Android: Google Play Console → upload AAB from EAS
- iOS: App Store Connect → upload IPA from EAS

### Local APK (development)

```bash
cd apps/mobile
npx expo run:android
```

---

## 17. API, SDK & Integrations

| Resource | Location                                                 |
| -------- | -------------------------------------------------------- |
| Swagger  | http://localhost:4000/api/docs                           |
| SDK      | `packages/sdk` — `createClient({ baseUrl, tenantSlug })` |
| API keys | Tenant → Settings → API                                  |
| Webhooks | Tenant → Settings → API (use `mock://` in dev)           |

Example SDK:

```typescript
import { createClient } from "@nexera/sdk";
const client = createClient({
  baseUrl: "http://localhost:4000/api/v1",
  tenantSlug: "acme",
});
const auth = await client.login("admin@acme.com", "password");
client.setAccessToken(auth.accessToken);
const kpis = await client.getKpis();
```

---

## 18. Testing & Quality

```bash
pnpm test:phase1   # Auth, RBAC, subscription — 15 tests
pnpm test:phase2   # CRM, Sales, Inventory — 19 tests
pnpm test:phase3   # Purchase, Accounts, HRMS — 20 tests
pnpm test:phase4   # Service, Mfg, Docs, Workflow — 14 tests
pnpm test:phase5   # Mobile API — 13 tests
pnpm test:phase6   # Analytics, API, Helpdesk — 11 tests
pnpm test:phase7   # Production infra — 12 tests
pnpm test:phase8   # Launch, billing, pilots — 11 tests
pnpm load-test     # Concurrent health requests
```

**Total: 115 integration tests**

---

## 19. Monitoring & Backups

| Task           | Command / Endpoint                               |
| -------------- | ------------------------------------------------ |
| Liveness       | `GET /api/v1/health/live`                        |
| Readiness      | `GET /api/v1/health/ready`                       |
| Server metrics | Super Admin dashboard                            |
| Daily backup   | `bash infrastructure/scripts/backup-postgres.sh` |
| Retention      | 7 daily / 4 weekly / 3 monthly                   |
| Uptime worker  | `apps/worker` polls health, sends alerts         |

---

## 20. Troubleshooting

| Problem                 | Solution                                            |
| ----------------------- | --------------------------------------------------- |
| API won't start         | Check Postgres on :5433, `DATABASE_URL`             |
| 403 MODULE_NOT_ENTITLED | Plan doesn't include module; upgrade subscription   |
| Register slug taken     | Choose different workspace slug                     |
| Docker port conflict    | Postgres uses 5433 (not 5432)                       |
| Web build type errors   | Run `pnpm install` (React types pinned in root)     |
| Mobile can't reach API  | Use machine IP, not `localhost`, on physical device |
| Billing mock only       | Set Stripe/Razorpay env vars for production         |

---

## 21. What's Done vs Pending

See **[IMPLEMENTATION-STATUS.md](./IMPLEMENTATION-STATUS.md)** for the full matrix.

**Done:** All 8 phases, 115 tests, full ERP modules, mobile app, production scripts.  
**Pending:** Live VPS deploy, production payment keys, Firebase FCM config, app store publish, formal security audit, email/SMS gateway.

---

## Related Documents

| Document                                                           | Purpose                    |
| ------------------------------------------------------------------ | -------------------------- |
| [IMPLEMENTATION-STATUS.md](./IMPLEMENTATION-STATUS.md)             | Done vs pending            |
| [user-guide.md](./user-guide.md)                                   | End-user quick start       |
| [admin-guide.md](./admin-guide.md)                                 | Super Admin                |
| [support-runbook.md](./support-runbook.md)                         | Incident response          |
| [17-hostinger-vps-deployment.md](./17-hostinger-vps-deployment.md) | VPS technical detail       |
| [erpflow-complete-guide.html](./erpflow-complete-guide.html)       | HTML version of this guide |

---

_© Karan Digital Labs · ERPFlow v1.0.0_
