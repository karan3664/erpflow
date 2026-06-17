# ERPFlow Complete Guide (A to Z)

**Enterprise Multi-Tenant SaaS ERP + CRM**  
Version 1.1.0 · Karan Digital Labs

This guide covers: local setup (Windows + Mac), using the product, selling SaaS, Hostinger VPS, production deploy, Firebase (push), mobile builds, billing, and operations.

---

## Table of Contents

1. [What is ERPFlow?](#1-what-is-erpflow)
2. [Architecture Overview](#2-architecture-overview)
3. [Prerequisites](#3-prerequisites)
4. [Local Setup — Step by Step](#4-local-setup--step-by-step)
   - [4.1 Windows 10/11 — First-time setup](#41-windows-1011--first-time-setup-recommended-for-new-teammates)
   - [4.2 macOS / Linux](#42-macos--linux)
   - [4.3 Windows without Docker](#43-windows-without-docker-no-virtualization)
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

| Tool                       | Version  | Windows notes                                |
| -------------------------- | -------- | -------------------------------------------- |
| Node.js                    | 20 LTS   | https://nodejs.org — tick “Add to PATH”      |
| pnpm                       | 9+       | `npm install -g pnpm` after Node             |
| Docker Desktop             | Latest   | **Required** for Postgres + Redis on Windows |
| Git                        | Latest   | https://git-scm.com/download/win             |
| (Mobile) Expo CLI / EAS    | Optional | Not needed for web/API demo                  |
| (Production) Hostinger VPS | 4GB+ RAM | Only for deploy                              |

### Windows — before you start

1. **Docker Desktop** must show **Running** (whale icon in system tray).
2. In Docker Desktop → **Settings → General** → enable **Use the WSL 2 based engine**.
3. In Docker Desktop → **Settings → Resources** → allocate at least **4 GB RAM**.
4. Use **PowerShell** or **Windows Terminal** (not old `cmd` unless you prefer it).
5. If your company uses a **VPN or proxy**, Docker image pulls may fail — see [§4.1 Step 4](#step-4--start-database--redis-docker).

---

## 4. Local Setup — Step by Step

### 4.1 Windows 10/11 — First-time setup (recommended for new teammates)

Follow these steps **in order** on a fresh Windows machine. Example folder: `D:\Projects\GitHub\ERPSolution` (your path can differ).

#### Step 1 — Install software

| #   | Install                                                           | Verify in PowerShell                         |
| --- | ----------------------------------------------------------------- | -------------------------------------------- |
| 1   | [Node.js 20 LTS](https://nodejs.org)                              | `node -v` → `v20.x.x`                        |
| 2   | pnpm                                                              | `npm install -g pnpm` then `pnpm -v` → `9.x` |
| 3   | [Git](https://git-scm.com/download/win)                           | `git --version` → `git version 2.x`          |
| 4   | [Docker Desktop](https://www.docker.com/products/docker-desktop/) | `docker -v` and Docker tray icon = Running   |

> **Ignore this warning (safe):**  
> `WARN The "pnpm" field in package.json is no longer read by pnpm` — it does not block setup.

**Install Git on Windows (if `git` is not recognized):**

1. Download: https://git-scm.com/download/win → run installer.
2. On the **“Adjusting your PATH environment”** screen, select  
   **“Git from the command line and also from 3rd-party software”** (recommended).
3. Finish install → **close PowerShell completely** → open a **new** PowerShell window.
4. Verify: `git --version`

If you still see `git is not recognized`:

- Restart the PC once (PATH refresh).
- Or add manually: **Settings → System → About → Advanced system settings → Environment Variables** → under **Path** add `C:\Program Files\Git\cmd`
- Open **new** PowerShell and run `git --version` again.

**Already have the folder but no Git?** You can download the repo as ZIP from GitHub → Extract to `D:\Projects\GitHub\ERPSolution` — but for `git pull` later you **must** install Git.

#### Step 2 — Clone the repository

Open **PowerShell**:

```powershell
# Example: go to your projects folder
cd D:\Projects\GitHub

# Clone (use your team's repo URL)
git clone https://github.com/karan3664/erpflow.git ERPSolution
# OR Intuit: git clone git@github.intuit.com:kbrahmaxatr/erpflow.git ERPSolution

cd ERPSolution
```

#### Step 3 — Install project dependencies

```powershell
pnpm install
```

Wait until it finishes (first time can take 2–5 minutes).

#### Step 4 — Start database & Redis (Docker)

```powershell
pnpm docker:up
```

This runs: `docker compose -f infrastructure/docker/docker-compose.yml up -d`

**Expected:** Postgres on `localhost:5433`, Redis on `localhost:6380`.

**Verify containers are running:**

```powershell
docker ps
```

You should see `postgres` and `redis` containers with status **Up**.

##### If you see: `unable to get image 'postgres:16-alpine' ... 500 Internal Server Error`

This is a **Docker image pull** problem (not an ERPFlow code bug). Try in order:

1. **Confirm Docker Desktop is running** (tray icon — not just installed).
2. **Restart Docker Desktop** → wait until “Engine running” → run `pnpm docker:up` again.
3. **Use the helper script** (retries pull automatically):

```powershell
pnpm docker:up
```

4. **Pull images manually** if step 3 still fails:

```powershell
docker pull postgres:16-alpine
docker pull redis:7-alpine
docker compose -f infrastructure/docker/docker-compose.yml up -d
```

5. **Check Docker works at all:**

```powershell
docker info
docker ps
```

If `docker info` fails → Docker Desktop not started or WSL2 missing.

6. **Check internet / VPN** — disconnect VPN or set Docker Desktop → Settings → Proxies.
7. **Corporate network** — ask IT to allow `registry-1.docker.io`.
8. **Virtualization** — BIOS me Intel VT-x / AMD-V ON hona chahiye (Docker Desktop installer usually warns).
9. **Reset Docker** (last resort): Docker Desktop → Troubleshoot → Restart / Clean data.

**Verify success:**

```powershell
docker ps
```

You must see `postgres` and `redis` with status **Up (healthy)**.

**Stop containers:**

```powershell
pnpm docker:down
```

#### Docker: Virtualization not detected

If Docker Desktop shows:

> **Virtualization support not detected**  
> Engine stopped

`pnpm docker:up` **will not work** until this is fixed. This is a **PC / BIOS** setting, not an ERPFlow bug.

**Step A — Check if virtualization is off (PowerShell as Admin):**

```powershell
systeminfo
```

Look for **Hyper-V Requirements** → `A hypervisor has been detected` = good.  
If it says virtualization is **not enabled in firmware** → go to BIOS (Step B).

**Step B — Enable in BIOS/UEFI (most common fix)**

1. **Restart** PC → press BIOS key during boot: **F2**, **F10**, **Del**, or **Esc** (Dell/HP/Lenovo vary).
2. Find one of these menus (name varies by brand):
   - **Intel:** `Intel Virtualization Technology (VT-x)` → **Enabled**
   - **AMD:** `SVM Mode` or `AMD-V` → **Enabled**
   - Sometimes under: _Advanced → CPU Configuration_ or _Security → Virtualization_
3. **Save & Exit** (often F10).
4. Boot Windows → open **Docker Desktop** → wait for **Engine running**.

**Step C — Enable Windows features (Windows 10/11 Pro)**

Open PowerShell **as Administrator**:

```powershell
dism.exe /online /enable-feature /featurename:VirtualMachinePlatform /all /norestart
dism.exe /online /enable-feature /featurename:Microsoft-Hyper-V /all /norestart
```

Restart PC. Install/update [WSL2](https://learn.microsoft.com/en-us/windows/wsl/install):

```powershell
wsl --install
```

Restart again → Docker Desktop → Settings → General → **Use the WSL 2 based engine** ✅

**Step D — Company laptop / IT lock**

If BIOS is locked or virtualization is blocked by policy:

- Contact **IT admin** — ask to enable **VT-x/AMD-V** and allow **Docker Desktop** or **WSL2**.
- Without virtualization, Docker Desktop **cannot run** on that machine.

**Step E — Verify Docker is healthy**

```powershell
docker info
docker ps
pnpm docker:up
```

Tray icon should say **Engine running** (not "Engine stopped").

#### Docker: WSL not installed

If Docker Desktop shows:

> **WSL not installed**  
> `wsl is not installed`

Docker **needs WSL 2** on Windows 10/11. Fix:

1. Open **PowerShell as Administrator** (right-click Start → Terminal (Admin)).
2. Run:

```powershell
wsl --install
```

3. **Restart the PC** (required — do not skip).
4. After reboot, open PowerShell (Admin) again and update WSL:

```powershell
wsl --update
wsl --set-default-version 2
```

5. Open **Docker Desktop** → wait until **Engine running**.
6. Docker Desktop → **Settings → General** → **Use the WSL 2 based engine** ✅
7. Test:

```powershell
wsl --version
docker info
pnpm docker:up
```

**If `wsl --install` fails:** Enable Windows features (Admin PowerShell):

```powershell
dism.exe /online /enable-feature /featurename:Microsoft-Windows-Subsystem-Linux /all /norestart
dism.exe /online /enable-feature /featurename:VirtualMachinePlatform /all /norestart
```

Restart → run `wsl --install` again.

**Still blocked?** Use [§4.3 Windows without Docker](#43-windows-without-docker-no-virtualization) — install PostgreSQL only, skip Docker entirely.

**Alternative (no Docker — advanced):** Install PostgreSQL 16 and Redis for Windows manually, point `DATABASE_URL` / `REDIS_URL` in `.env` to local installs. Not recommended for first setup — fix virtualization if possible.

#### Step 5 — Create environment files

Copy example env files (PowerShell):

```powershell
Copy-Item packages\database\.env.example packages\database\.env
Copy-Item apps\api\.env.example apps\api\.env
Copy-Item apps\web\.env.example apps\web\.env.local
Copy-Item apps\admin\.env.example apps\admin\.env.local
```

**Minimum values** (already in `.env.example`; only change if ports differ):

`packages/database/.env` and `apps/api/.env`:

```env
DATABASE_URL=postgresql://nexera:nexera@localhost:5433/nexera?schema=public
REDIS_URL=redis://localhost:6380
JWT_SECRET=dev-secret-change-in-production-min-32-chars
JWT_REFRESH_SECRET=dev-refresh-secret-change-in-production
JWT_EXPIRES_IN=8h
PORT=4000
STORAGE_DRIVER=local
UPLOAD_DIR=./uploads
```

`apps/web/.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:4000/api/v1
```

`apps/admin/.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:4000/api/v1
```

#### Step 6 — Database migrate & seed

```powershell
pnpm db:generate
pnpm db:migrate
pnpm db:seed
```

**Expected:** “Done. Super Admin: admin@erpflow.io / SuperAdmin@123” and pilot tenants created.

#### Step 7 — Build API (first time)

```powershell
cd apps\api
pnpm run build
cd ..\..
```

#### Step 8 — Run the app (3 terminals)

Keep **Docker running**. Open **3 separate PowerShell windows**, all in the project folder (`ERPSolution`):

**Terminal 1 — API (must stay open)**

```powershell
cd D:\Projects\GitHub\ERPSolution\apps\api
pnpm dev
```

Wait for: `Nest application successfully started` on port **4000**.

**Terminal 2 — Web app**

```powershell
cd D:\Projects\GitHub\ERPSolution\apps\web
pnpm dev
```

If port 3000 is busy:

```powershell
pnpm dev --port 3002
```

**Terminal 3 — Super Admin (optional)**

```powershell
cd D:\Projects\GitHub\ERPSolution\apps\admin
pnpm dev
```

#### Step 9 — Open in browser & login

| What               | URL                                 |
| ------------------ | ----------------------------------- |
| Landing / Register | http://localhost:3000               |
| Login              | http://localhost:3000/login         |
| API health         | http://localhost:4000/api/v1/health |
| Swagger            | http://localhost:4000/api/docs      |
| Super Admin        | http://localhost:3001/login         |

**Quick test (PowerShell):**

```powershell
curl http://localhost:4000/api/v1/health
```

**Demo login (pre-seeded):**

| Field          | Value                       |
| -------------- | --------------------------- |
| Workspace slug | `pilot-textiles`            |
| Email          | `admin@pilot-textiles.test` |
| Password       | `Pilot@123`                 |

**Super Admin:**

| Email | `admin@erpflow.io` |
| Password | `SuperAdmin@123` |

#### Step 10 — Register your own workspace (optional)

1. http://localhost:3000/register
2. Slug: only `a-z`, `0-9`, `-` (e.g. `my-company` — **no dots**)
3. Complete `/onboarding` wizard
4. Add team: **Settings → Users** and **Settings → Roles**

#### Windows setup checklist

- [ ] Docker Desktop running, `docker ps` shows postgres + redis
- [ ] `pnpm db:seed` completed without errors
- [ ] API terminal running on port 4000
- [ ] Web terminal running on port 3000 (or 3002)
- [ ] Health URL returns `{"status":"ok",...}`
- [ ] Login works with pilot or your registered workspace

---

### 4.2 macOS / Linux

#### Step 1 — Clone the repository

```bash
git clone https://github.com/karan3664/erpflow.git nexera-platform
cd nexera-platform
```

#### Step 2 — Install dependencies

```bash
pnpm install
```

#### Step 3 — Start infrastructure (Postgres + Redis)

```bash
pnpm docker:up
```

- PostgreSQL: `localhost:5433` (user/pass/db: `nexera`)
- Redis: `localhost:6380`

#### Step 4 — Environment variables

```bash
cp packages/database/.env.example packages/database/.env
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local
cp apps/admin/.env.example apps/admin/.env.local
```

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

#### Step 5 — Database migrate & seed

```bash
pnpm db:generate
pnpm db:migrate
pnpm db:seed
```

#### Step 6 — Build API

```bash
cd apps/api && pnpm run build
```

---

### 4.3 Windows without Docker (no virtualization)

Use this if Docker Desktop shows **"Virtualization support not detected"** and IT cannot enable BIOS virtualization.

| Component   | Docker setup | Without Docker                                   |
| ----------- | ------------ | ------------------------------------------------ |
| PostgreSQL  | Required     | **Required** — install natively                  |
| Redis       | In Docker    | **Optional** — API runs without it for local dev |
| Node + pnpm | Required     | Required                                         |

#### Step 1 — Install PostgreSQL on Windows

1. Download: https://www.postgresql.org/download/windows/ (PostgreSQL 16).
2. Run installer — remember the **postgres superuser password** you set.
3. Port: use **5432** (default) or **5433** (to match docs).
4. Open **pgAdmin** or **SQL Shell (psql)** and run:

```sql
CREATE USER nexera WITH PASSWORD 'nexera';
CREATE DATABASE nexera OWNER nexera;
GRANT ALL PRIVILEGES ON DATABASE nexera TO nexera;
```

#### Step 2 — Skip Redis (simplest)

In `apps/api/.env`, you can **comment out** or remove `REDIS_URL`:

```env
# REDIS_URL=redis://localhost:6380
```

Health check will show `redis: skipped` — **login, CRM, settings all work** for local dev.

_(Optional: install [Memurai](https://www.memurai.com/) (Redis for Windows) on port 6379 and set `REDIS_URL=redis://localhost:6379`.)_

#### Step 3 — Environment files

`packages/database/.env` and `apps/api/.env`:

```env
# If Postgres on default port 5432:
DATABASE_URL=postgresql://nexera:nexera@localhost:5432/nexera?schema=public

# If you used port 5433:
# DATABASE_URL=postgresql://nexera:nexera@localhost:5433/nexera?schema=public

JWT_SECRET=dev-secret-change-in-production-min-32-chars
JWT_REFRESH_SECRET=dev-refresh-secret-change-in-production
JWT_EXPIRES_IN=8h
PORT=4000
STORAGE_DRIVER=local
UPLOAD_DIR=./uploads
```

`apps/web/.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:4000/api/v1
```

#### Step 4 — Migrate & seed (no `pnpm docker:up`)

```powershell
cd D:\Projects\GitHub\ERPSolution
pnpm install
pnpm db:generate
pnpm db:migrate
pnpm db:seed
cd apps\api
pnpm run build
pnpm dev
```

New terminal:

```powershell
cd D:\Projects\GitHub\ERPSolution\apps\web
pnpm dev
```

#### Step 5 — Login

Same as Docker path: http://localhost:3000/login — `pilot-textiles` / `admin@pilot-textiles.test` / `Pilot@123`

> **Recommendation:** Docker is still easier when virtualization works. Use §4.3 only when Docker cannot run.

---

## 5. Running All Services

Open **separate terminals** (on Windows: 3 PowerShell windows).

| Service | Command                                          | URL                            |
| ------- | ------------------------------------------------ | ------------------------------ |
| API     | `cd apps/api && pnpm dev`                        | http://localhost:4000/api/v1   |
| Swagger | —                                                | http://localhost:4000/api/docs |
| Web     | `cd apps/web && pnpm dev`                        | http://localhost:3000          |
| Admin   | `cd apps/admin && pnpm dev`                      | http://localhost:3001          |
| Worker  | `cd apps/worker && pnpm run build && pnpm start` | (background health monitor)    |
| Mobile  | `cd apps/mobile && pnpm dev`                     | Expo dev tools                 |

> **Windows:** API **must** stay running in its own terminal. Closing it breaks login/register.

**Port 3000 already in use?**

```powershell
cd apps\web
pnpm dev --port 3002
```

**Or use Turbo (all dev servers — Mac/Linux or advanced):**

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

### Windows-specific

| Problem                                                 | Solution                                                                                                             |
| ------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `git is not recognized` / `CommandNotFoundException`    | Install Git — see [§4.1 Step 1](#step-1--install-software); restart PowerShell; `git --version`                      |
| **Docker: "Virtualization support not detected"**       | Enable VT-x/AMD-V in BIOS + Windows features — see [§4.1 Docker virtualization](#docker-virtualization-not-detected) |
| **Docker: "WSL not installed"**                         | Admin PowerShell: `wsl --install` → restart PC → `wsl --update` → open Docker Desktop                                |
| Docker Desktop **Engine stopped**                       | Open Docker Desktop; fix WSL/virtualization first; then Restart from tray menu                                       |
| `pnpm docker:up` fails — `postgres:16-alpine` 500 error | Docker not running or network blocked — see [§4.1 Step 4](#step-4--start-database--redis-docker)                     |
| `pnpm : File cannot be loaded` (execution policy)       | Run PowerShell as Admin: `Set-ExecutionPolicy RemoteSigned -Scope CurrentUser`                                       |
| `docker` not recognized                                 | Install Docker Desktop; restart PC; open Docker Desktop first                                                        |
| Port 5433 / 6380 in use                                 | `docker ps` — stop old containers; or change ports in `docker-compose.yml`                                           |
| Login / register fails                                  | Start API: `cd apps\api && pnpm dev` — keep terminal open                                                            |
| Web opens but API errors                                | Check `apps\web\.env.local` → `NEXT_PUBLIC_API_URL=http://localhost:4000/api/v1`                                     |
| Slug rejected on register                               | Use only lowercase letters, numbers, hyphens (no `.com`)                                                             |
| Slow `pnpm install`                                     | Normal on first run; ensure stable internet                                                                          |

### All platforms

| Problem                 | Solution                                             |
| ----------------------- | ---------------------------------------------------- |
| API won't start         | Check Postgres on :5433, `DATABASE_URL`              |
| 403 MODULE_NOT_ENTITLED | Plan doesn't include module; upgrade subscription    |
| Register slug taken     | Choose different workspace slug                      |
| Docker port conflict    | Postgres uses 5433 (not 5432)                        |
| Web build type errors   | Run `pnpm install` (React types pinned in root)      |
| Mobile can't reach API  | Use machine IP, not `localhost`, on physical device  |
| Billing mock only       | Set Stripe/Razorpay env vars for production          |
| 401 / session expired   | Re-login; API `JWT_EXPIRES_IN=8h` in `apps/api/.env` |

---

## 21. What's Done vs Pending

See **[IMPLEMENTATION-STATUS.md](./IMPLEMENTATION-STATUS.md)** for the full matrix.

**Done:** All 8 phases, 115 tests, full ERP modules, mobile app, production scripts.  
**Pending:** Live VPS deploy, production payment keys, Firebase FCM config, app store publish, formal security audit, email/SMS gateway.

---

## Related Documents

| Document                                                           | Purpose                    |
| ------------------------------------------------------------------ | -------------------------- |
| [ADDONS-v1.1.md](./ADDONS-v1.1.md)                                 | Roles, settings UI, RBAC   |
| [IMPLEMENTATION-STATUS.md](./IMPLEMENTATION-STATUS.md)             | Done vs pending            |
| [user-guide.md](./user-guide.md)                                   | End-user quick start       |
| [admin-guide.md](./admin-guide.md)                                 | Super Admin                |
| [support-runbook.md](./support-runbook.md)                         | Incident response          |
| [17-hostinger-vps-deployment.md](./17-hostinger-vps-deployment.md) | VPS technical detail       |
| [erpflow-complete-guide.html](./erpflow-complete-guide.html)       | HTML version of this guide |

---

_© Karan Digital Labs · ERPFlow v1.0.0_
