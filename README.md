<p align="center">
  <img src="apps/web/public/branding/kdl-logo-small.webp" alt="Karan Digital Labs" width="72" height="72" />
</p>

<h1 align="center">ERPFlow</h1>

<p align="center">
  <strong>Enterprise multi-tenant SaaS ERP + CRM for growing Indian businesses</strong>
</p>

<p align="center">
  <a href="#quick-start">Quick Start</a> ·
  <a href="#demo-credentials">Demo Login</a> ·
  <a href="#testing">Testing</a> ·
  <a href="#documentation">Docs</a> ·
  <a href="https://karandigitallabs.com">Karan Digital Labs</a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/version-1.1.0-blue" alt="Version" />
  <img src="https://img.shields.io/badge/node-%3E%3D20-green" alt="Node 20+" />
  <img src="https://img.shields.io/badge/tests-115%2F115-brightgreen" alt="Tests" />
  <img src="https://img.shields.io/badge/license-Proprietary-lightgrey" alt="License" />
</p>

---

## Overview

**ERPFlow** (`nexera-platform`) is a production-grade, multi-tenant SaaS platform built for Indian SMBs. One codebase powers CRM, sales, inventory, purchase, accounts, HRMS, service, manufacturing, mobile field apps, analytics, API management, and white-label branding.

| Layer       | Stack                                         |
| ----------- | --------------------------------------------- |
| API         | NestJS · Prisma · PostgreSQL · Redis · BullMQ |
| Web & Admin | Next.js 15 · React 19 · Tailwind · Redux      |
| Mobile      | Expo · React Native                           |
| Infra       | Docker · Nginx · GitHub Actions               |

### Modules included

CRM · Sales · Inventory · Purchase · Accounts · HRMS · Service · Manufacturing · Projects · Documents · Workflow · Analytics · Helpdesk · Mobile · API & Webhooks · White-label

### v1.1 add-ons (June 2026)

| Feature             | Path                 | Description                                    |
| ------------------- | -------------------- | ---------------------------------------------- |
| **Custom roles**    | `/settings/roles`    | Create roles, pick modules, sidebar visibility |
| **RBAC sidebar**    | All modules          | Menu filtered by plan + role permissions       |
| **Team management** | `/settings/users`    | Invite users, assign role, activate/deactivate |
| **Domain verify**   | `/settings/branding` | DNS records, verify, remove custom domains     |
| **API console**     | `/settings/api`      | Keys, webhooks, usage stats                    |
| **Departments**     | `/settings/branches` | Branches + departments for scoped roles        |

Full details: [docs/ADDONS-v1.1.md](docs/ADDONS-v1.1.md)

---

## Prerequisites

| Tool                                                              | Version |
| ----------------------------------------------------------------- | ------- |
| [Node.js](https://nodejs.org/)                                    | 20+     |
| [pnpm](https://pnpm.io/)                                          | 9+      |
| [Docker Desktop](https://www.docker.com/products/docker-desktop/) | Latest  |
| [Git](https://git-scm.com/)                                       | Latest  |

---

## Quick Start

### 1. Clone & install

```bash
git clone https://github.intuit.com/kbrahmaxatr/erpflow.git
cd erpflow
pnpm install
```

> **GitHub.com mirror:** If the repo is published at `https://github.com/karan3664/erpflow`, use that clone URL instead.

### 2. Start database & cache

```bash
pnpm docker:up
```

| Service    | URL / Port                                                     |
| ---------- | -------------------------------------------------------------- |
| PostgreSQL | `localhost:5433` — user `nexera` / pass `nexera` / db `nexera` |
| Redis      | `localhost:6380`                                               |

### 3. Environment files

Copy the example env files (secrets are **not** committed to git):

```bash
cp packages/database/.env.example packages/database/.env
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local
cp apps/admin/.env.example apps/admin/.env.local
```

### 4. Database migrate & seed

```bash
pnpm db:generate
pnpm db:migrate
pnpm db:seed
```

This creates subscription plans, a **Super Admin** account, and three **pilot tenants** for demos.

### 5. Build API (first time)

```bash
cd apps/api && pnpm run build && cd ../..
```

### 6. Run services

Open **three terminals** (API must stay running for login/register to work):

```bash
# Terminal 1 — API (port 4000)
cd apps/api && pnpm dev

# Terminal 2 — Tenant web app (port 3000)
cd apps/web && pnpm dev

# Terminal 3 — Super Admin (port 3001, optional)
cd apps/admin && pnpm dev
```

> **Port 3000 busy?** Run web on another port: `cd apps/web && pnpm dev --port 3002`

### 7. Open in browser

| App                | URL                                 |
| ------------------ | ----------------------------------- |
| Landing / Register | http://localhost:3000               |
| Tenant login       | http://localhost:3000/login         |
| Super Admin        | http://localhost:3001               |
| API Swagger        | http://localhost:4000/api/docs      |
| Health check       | http://localhost:4000/api/v1/health |

---

## Demo Credentials

### Pilot tenant (fastest demo — pre-seeded data)

| Field          | Value                       |
| -------------- | --------------------------- |
| Workspace slug | `pilot-textiles`            |
| Email          | `admin@pilot-textiles.test` |
| Password       | `Pilot@123`                 |

Other pilots: `pilot-auto`, `pilot-foods` (same password).

### Super Admin panel

| Field    | Value                       |
| -------- | --------------------------- |
| URL      | http://localhost:3001/login |
| Email    | `admin@erpflow.io`          |
| Password | `SuperAdmin@123`            |

### Register a new workspace

1. Go to **Create workspace** on the landing page (`/register`).
2. Use a slug with **lowercase letters, numbers, and hyphens only** — e.g. `acme-corp` (not `acme.com`).
3. Complete the onboarding wizard at `/onboarding`.

### Add team members (existing workspace)

1. Login as **Client Admin** (or user with Users permission).
2. **Settings → Roles** — create a role and choose which modules appear in sidebar.
3. **Settings → Users** — add email, name, role, password (or auto-generate).
4. Share **workspace slug** + credentials; user signs in at `/login`.

---

## Testing

Integration tests cover all 8 development phases (**115 tests**). The API must be running on port `4000`.

```bash
# Run all phase tests
pnpm test:phase1
pnpm test:phase2
pnpm test:phase3
pnpm test:phase4
pnpm test:phase5
pnpm test:phase6
pnpm test:phase7
pnpm test:phase8
```

### Quick smoke test

```bash
curl http://localhost:4000/api/v1/health
# Expected: {"status":"ok", ...}

# Full page + settings API smoke (login required — uses pilot tenant)
node scripts/smoke-all-pages.mjs
```

### Database GUI

```bash
pnpm db:studio
```

---

## Project Structure

```
nexera-platform/
├── apps/
│   ├── api/          # NestJS REST API
│   ├── web/          # Tenant-facing Next.js app
│   ├── admin/        # Super Admin panel
│   ├── mobile/       # Expo mobile app
│   └── worker/       # Background jobs
├── packages/
│   ├── database/     # Prisma schema & migrations
│   └── shared/       # Shared types & utilities
├── infrastructure/   # Docker, nginx, deploy scripts
├── scripts/          # Phase test runners & load tests
└── docs/             # Full guides & runbooks
```

---

## Documentation

| Document                                                 | Description                             |
| -------------------------------------------------------- | --------------------------------------- |
| [ERPFlow Complete Guide](docs/ERPFlow-Complete-Guide.md) | Full A–Z setup, deploy, billing, mobile |
| [v1.1 Add-ons](docs/ADDONS-v1.1.md)                      | Roles, RBAC, settings UI, modules       |
| [Implementation Status](docs/IMPLEMENTATION-STATUS.md)   | Phase-wise done vs pending              |
| [User Guide](docs/user-guide.md)                         | Tenant admin: users, roles, settings    |
| [Admin Guide](docs/admin-guide.md)                       | Super Admin operations                  |
| [Support Runbook](docs/support-runbook.md)               | Ops & incident response                 |

---

## Troubleshooting

| Issue                                   | Fix                                     |
| --------------------------------------- | --------------------------------------- |
| Registration fails / “Cannot reach API” | Start API: `cd apps/api && pnpm dev`    |
| Port 3000 in use                        | `cd apps/web && pnpm dev --port 3002`   |
| Slug rejected                           | Use only `a-z`, `0-9`, `-` (no dots)    |
| DB connection error                     | `pnpm docker:up` then `pnpm db:migrate` |
| Empty plans dropdown                    | Run `pnpm db:seed`                      |

---

## Production

Production Docker, nginx, backups, and Hostinger VPS deploy scripts are in `infrastructure/`. See [ERPFlow Complete Guide §13](docs/ERPFlow-Complete-Guide.md#13-production-deployment).

Live payment keys (Stripe / Razorpay), Firebase push, and VPS deploy are configured per environment — mock billing works out of the box for local demos.

---

## License

Proprietary — © Karan Digital Labs. All rights reserved.

---

<p align="center">
  <a href="https://karandigitallabs.com">
    <img src="apps/web/public/branding/kdl-logo-small.webp" alt="Karan Digital Labs" width="48" height="48" />
  </a>
</p>

<p align="center">
  <strong>Engineered by <a href="https://karandigitallabs.com">Karan Digital Labs</a></strong><br />
  <a href="https://karandigitallabs.com">karandigitallabs.com</a> ·
  <a href="mailto:hello@karandigitallabs.com">hello@karandigitallabs.com</a>
</p>

<p align="center">
  <sub>ERPFlow v1.1.0 · Multi-tenant ERP + CRM SaaS</sub>
</p>
