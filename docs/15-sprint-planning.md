# Sprint Planning — ERPFlow SaaS

# Complete Sprint Backlog (34 Sprints / 68 Weeks)

**Project:** ERPFlow SaaS  
**Sprint Duration:** 2 weeks  
**Team:** 2 BE, 2 FE, 1 Mobile, 1 DevOps, 1 QA, 1 PM  
**Hosting Target:** Hostinger VPS (Docker + Nginx + Cloudflare)

> Master spec: [00-ERPFlow-MASTER-SPEC.md](./00-ERPFlow-MASTER-SPEC.md)

---

## Sprint Overview

| Phase                               | Sprints | Weeks | Focus                                                  |
| ----------------------------------- | ------- | ----- | ------------------------------------------------------ |
| 1 — Platform Core                   | 1–5     | 1–10  | Monorepo, design system, auth, tenant_id, subscription |
| 2 — CRM + Sales + Inventory         | 6–10    | 11–20 | Core business modules                                  |
| 3 — Purchase + Accounts + HRMS      | 11–15   | 21–30 | Finance + HR                                           |
| 4 — Service + Mfg + Assets + Docs   | 16–20   | 31–40 | Operations modules                                     |
| 5 — Mobile App                      | 21–24   | 41–48 | React Native + offline sync                            |
| 6 — Analytics + Notifications + API | 25–28   | 49–56 | Reporting, comms, public API                           |
| 7 — Hostinger VPS + Launch          | 29–32   | 57–64 | Production deploy, SSL, backups                        |
| 8 — Hardening + v1.0                | 33–34   | 65–68 | Security audit, pilots, launch                         |

**Total: 34 sprints**

---

## PHASE 1 — PLATFORM CORE

### Sprint 1: Foundation + Monorepo (Weeks 1–2) ✅ In Progress

**Goal:** Dev environment + CI green

| ID    | Work                                                          |
| ----- | ------------------------------------------------------------- |
| S1-01 | Turborepo monorepo (pnpm workspaces)                          |
| S1-02 | PostgreSQL + Redis Docker Compose                             |
| S1-03 | Prisma schema — platform models (Super Admin, tenants, plans) |
| S1-04 | Prisma schema — tenant-scoped models with `tenantId`          |
| S1-05 | NestJS bootstrap + Swagger + health endpoint                  |
| S1-06 | CI pipeline (lint, typecheck, build)                          |
| S1-07 | Next.js web scaffold + ShadCN (Button, Input, Card, Label)    |
| S1-08 | Next.js admin scaffold                                        |
| S1-09 | Shared packages: `types`, `permissions`, `utils`              |
| S1-10 | Database seed (plans, modules, super admin)                   |
| S1-11 | ERD + API design docs                                         |

---

### Sprint 2: Design System + tenant_id Architecture (Weeks 3–4)

**Goal:** ERPFlow UI tokens + tenant isolation

| ID    | Work                                                          |
| ----- | ------------------------------------------------------------- |
| S2-01 | `packages/ui` — design tokens (#2563EB primary, full palette) |
| S2-02 | Dark mode + theme switcher (persist preferences)              |
| S2-03 | Sidebar layout shell (Linear/Stripe style)                    |
| S2-04 | Tenant middleware (subdomain / header / JWT)                  |
| S2-05 | Tenant context (AsyncLocalStorage)                            |
| S2-06 | Tenant Guard + automatic `tenantId` query filters             |
| S2-07 | Refactor all tenant tables to `tenant_id` column + indexes    |
| S2-08 | Tenant registration API + provisioning                        |
| S2-09 | Login + register UI (white-label ready login screen)          |
| S2-10 | Tenant isolation integration tests                            |

---

### Sprint 3: Authentication + Security (Weeks 5–6)

**Goal:** Enterprise auth flows

| ID    | Work                                         |
| ----- | -------------------------------------------- |
| S3-01 | Login / register / JWT + refresh rotation    |
| S3-02 | Forgot / reset password + email verification |
| S3-03 | OTP login (email/SMS via Redis)              |
| S3-04 | MFA (TOTP) setup + verify                    |
| S3-05 | Session + device management                  |
| S3-06 | IP restriction per tenant (optional)         |
| S3-07 | `packages/auth` — JWT helpers, guards        |
| S3-08 | Auth Redux slice + API interceptors (web)    |
| S3-09 | Field Staff role added to hierarchy          |

---

### Sprint 4: Subscription + Module Marketplace (Weeks 7–8)

**Goal:** Plans control module access

| ID    | Work                                                   |
| ----- | ------------------------------------------------------ |
| S4-01 | Plans: Trial, Monthly, Quarterly, Yearly, **Lifetime** |
| S4-02 | Module catalog + marketplace API                       |
| S4-03 | Subscription creation + entitlements                   |
| S4-04 | ModuleEntitlementGuard                                 |
| S4-05 | Limits: users, branches, storage, mobile users, API    |
| S4-06 | Expiry cron (BullMQ) + auto-restrict access            |
| S4-07 | Renewal notifications (7/3/1 day)                      |
| S4-08 | Stripe + Razorpay webhook handlers                     |
| S4-09 | Billing page UI + module marketplace UI                |
| S4-10 | Upgrade / downgrade / cancel flows                     |

---

### Sprint 5: RBAC + Super Admin + Audit (Weeks 9–10)

**Goal:** Platform governance

| ID    | Work                                                         |
| ----- | ------------------------------------------------------------ |
| S5-01 | RBAC: roles, permissions, permission groups                  |
| S5-02 | Module + page + action level permissions                     |
| S5-03 | `packages/permissions` — permission matrix                   |
| S5-04 | User invite + branch + department CRUD                       |
| S5-05 | Audit logs (platform + tenant, append-only)                  |
| S5-06 | Super Admin dashboard API (MRR, ARR, clients, server health) |
| S5-07 | Super Admin UI: clients, plans, modules, revenue widgets     |
| S5-08 | Support tickets module (Super Admin)                         |
| S5-09 | CPU / memory / DB health widgets on admin dashboard          |

---

## PHASE 2 — CRM + SALES + INVENTORY

### Sprint 6: CRM Module (Weeks 11–12)

| ID    | Work                                      |
| ----- | ----------------------------------------- |
| S6-01 | Leads, enquiries CRUD (tenant_id scoped)  |
| S6-02 | Opportunities + pipeline stages           |
| S6-03 | Follow-ups, tasks, meetings, calls, notes |
| S6-04 | Lead assignment + scoring                 |
| S6-05 | Pipeline kanban UI                        |
| S6-06 | CRM dashboard widgets                     |

### Sprint 7: CRM Advanced + Integrations (Weeks 13–14)

| ID    | Work                               |
| ----- | ---------------------------------- |
| S7-01 | Lead scoring rules engine          |
| S7-02 | Auto-assignment rules              |
| S7-03 | Email tracking                     |
| S7-04 | WhatsApp integration (logs + send) |
| S7-05 | Pipeline analytics API + UI        |

### Sprint 8: Sales Module (Weeks 15–16)

| ID    | Work                                                  |
| ----- | ----------------------------------------------------- |
| S8-01 | Customers CRUD                                        |
| S8-02 | Quotations → sales orders → invoices                  |
| S8-03 | Payments recording                                    |
| S8-04 | PDF invoice generation                                |
| S8-05 | Sales UI (quote builder, order list, invoice preview) |

### Sprint 9: Sales Advanced (Weeks 17–18)

| ID    | Work                                     |
| ----- | ---------------------------------------- |
| S9-01 | POS transactions                         |
| S9-02 | Sales targets + commission calculation   |
| S9-03 | Sales reports + targets dashboard        |
| S9-04 | Sales order → inventory reservation hook |

### Sprint 10: Inventory Module (Weeks 19–20)

| ID     | Work                                              |
| ------ | ------------------------------------------------- |
| S10-01 | Products, categories, variants                    |
| S10-02 | Warehouses, bins                                  |
| S10-03 | Stock items, movements, batch/serial tracking     |
| S10-04 | Barcode / QR lookup API                           |
| S10-05 | Stock transfer + adjustment + audit               |
| S10-06 | Inventory UI (catalog, stock levels, scanner web) |

---

## PHASE 3 — PURCHASE + ACCOUNTS + HRMS

### Sprint 11: Purchase Module (Weeks 21–22)

| ID     | Work                                    |
| ------ | --------------------------------------- |
| S11-01 | Vendors CRUD                            |
| S11-02 | Purchase requests + POs                 |
| S11-03 | GRN + vendor quotations                 |
| S11-04 | Vendor comparison + performance scoring |
| S11-05 | PO → GRN → stock update flow            |

### Sprint 12: Accounts Core (Weeks 23–24)

| ID     | Work                          |
| ------ | ----------------------------- |
| S12-01 | Chart of Accounts             |
| S12-02 | Journal entries + posting     |
| S12-03 | GST / VAT / TDS configuration |
| S12-04 | Trial balance UI              |

### Sprint 13: Accounts Reports (Weeks 25–26)

| ID     | Work                                  |
| ------ | ------------------------------------- |
| S13-01 | AR/AP tracking                        |
| S13-02 | Bank reconciliation                   |
| S13-03 | P&L, Balance Sheet, Cash Flow reports |
| S13-04 | Auto journal from invoices/payments   |

### Sprint 14: HRMS Module (Weeks 27–28)

| ID     | Work                             |
| ------ | -------------------------------- |
| S14-01 | Employee management              |
| S14-02 | Attendance + geo-fenced check-in |
| S14-03 | Leave requests + approvals       |
| S14-04 | Shift management                 |
| S14-05 | HRMS UI + attendance calendar    |

### Sprint 15: Payroll + Performance (Weeks 29–30)

| ID     | Work                         |
| ------ | ---------------------------- |
| S15-01 | Payroll processing           |
| S15-02 | Salary structures + payslips |
| S15-03 | Performance tracking         |
| S15-04 | Recruitment (basic pipeline) |

---

## PHASE 4 — SERVICE + MANUFACTURING + ASSETS + DOCS

### Sprint 16: Service Management (Weeks 31–32)

| ID     | Work                                        |
| ------ | ------------------------------------------- |
| S16-01 | Service tickets + job cards                 |
| S16-02 | SLA rules + technician assignment           |
| S16-03 | AMC management                              |
| S16-04 | Customer OTP completion + signature capture |
| S16-05 | Service kanban UI                           |

### Sprint 17: Manufacturing (Weeks 33–34)

| ID     | Work                            |
| ------ | ------------------------------- |
| S17-01 | BOM builder                     |
| S17-02 | Production orders + work orders |
| S17-03 | MRP calculation                 |
| S17-04 | Production → stock consumption  |

### Sprint 18: Project + Asset Management (Weeks 35–36)

| ID     | Work                                   |
| ------ | -------------------------------------- |
| S18-01 | Projects, tasks, milestones, teams     |
| S18-02 | Time tracking                          |
| S18-03 | Assets (machines, vehicles, equipment) |
| S18-04 | Depreciation + maintenance schedules   |

### Sprint 19: Document Management (Weeks 37–38)

| ID     | Work                         |
| ------ | ---------------------------- |
| S19-01 | Upload to Cloudflare R2 / S3 |
| S19-02 | Version control              |
| S19-03 | E-signature integration      |
| S19-04 | Expiry alerts                |
| S19-05 | Document library UI          |

### Sprint 20: Workflow + Notification Engine (Weeks 39–40)

| ID     | Work                                                    |
| ------ | ------------------------------------------------------- |
| S20-01 | Dynamic multi-level approval workflows                  |
| S20-02 | Conditional rules + escalations                         |
| S20-03 | Notification engine: email, SMS, WhatsApp, push, in-app |
| S20-04 | Notification preferences per user                       |
| S20-05 | Approval inbox UI                                       |

---

## PHASE 5 — MOBILE APP

### Sprint 21: Mobile Foundation (Weeks 41–42)

| ID     | Work                      |
| ------ | ------------------------- |
| S21-01 | Expo setup + navigation   |
| S21-02 | Auth + biometric unlock   |
| S21-03 | Push notifications (FCM)  |
| S21-04 | Employee app shell (tabs) |

### Sprint 22: Mobile HR + Sales (Weeks 43–44)

| ID     | Work                                          |
| ------ | --------------------------------------------- |
| S22-01 | Geo attendance + leave                        |
| S22-02 | Tasks + notifications                         |
| S22-03 | CRM mobile (leads, customers)                 |
| S22-04 | Sales mobile (orders, payments, GPS tracking) |

### Sprint 23: Mobile Inventory + Service (Weeks 45–46)

| ID     | Work                              |
| ------ | --------------------------------- |
| S23-01 | Barcode/QR scanner                |
| S23-02 | Stock lookup + transfer           |
| S23-03 | Service tickets + job cards       |
| S23-04 | Photo upload + customer signature |

### Sprint 24: Mobile Offline + Manager (Weeks 47–48)

| ID     | Work                                  |
| ------ | ------------------------------------- |
| S24-01 | Offline sync engine (MMKV queue)      |
| S24-02 | Background sync                       |
| S24-03 | Manager app: approvals, reports, KPIs |
| S24-04 | App store prep (iOS + Android)        |

---

## PHASE 6 — ANALYTICS + API + WHITE LABEL

### Sprint 25: Analytics + Reports (Weeks 49–50)

| ID     | Work                                  |
| ------ | ------------------------------------- |
| S25-01 | Dashboard builder (drag-drop widgets) |
| S25-02 | Report builder + KPI monitoring       |
| S25-03 | PDF + Excel export workers            |
| S25-04 | Scheduled reports (cron + email)      |

### Sprint 26: White Label + Helpdesk (Weeks 51–52)

| ID     | Work                                                 |
| ------ | ---------------------------------------------------- |
| S26-01 | White label: logo, name, theme, domain, login screen |
| S26-02 | Email template customization                         |
| S26-03 | Helpdesk module (internal + external tickets)        |
| S26-04 | Custom domain setup wizard (Cloudflare DNS)          |

### Sprint 27: API Management + SDK (Weeks 53–54)

| ID     | Work                                        |
| ------ | ------------------------------------------- |
| S27-01 | `packages/sdk` — typed API client           |
| S27-02 | API keys + rotation                         |
| S27-03 | Rate limiting per tenant (Redis)            |
| S27-04 | Webhooks (register, deliver, retry)         |
| S27-05 | Complete Swagger docs + API usage dashboard |

### Sprint 28: Security Hardening (Weeks 55–56)

| ID     | Work                                  |
| ------ | ------------------------------------- |
| S28-01 | Encryption at rest (sensitive fields) |
| S28-02 | OWASP Top 10 remediation              |
| S28-03 | Penetration testing                   |
| S28-04 | Cross-tenant leak test suite          |
| S28-05 | SOC 2 prep checklist                  |

---

## PHASE 7 — HOSTINGER VPS DEPLOYMENT

### Sprint 29: Docker Production Config (Weeks 57–58)

| ID     | Work                                              |
| ------ | ------------------------------------------------- |
| S29-01 | `docker-compose.prod.yml` for Hostinger VPS       |
| S29-02 | Multi-stage Dockerfiles (api, web, admin, worker) |
| S29-03 | Environment secrets management                    |
| S29-04 | PM2 ecosystem.config.js (hybrid fallback)         |
| S29-05 | Production `.env.production` template             |

### Sprint 30: Nginx + SSL + Cloudflare (Weeks 59–60)

| ID     | Work                                                            |
| ------ | --------------------------------------------------------------- |
| S30-01 | Nginx reverse proxy config (app, admin, api, tenant subdomains) |
| S30-02 | Let's Encrypt Certbot automation                                |
| S30-03 | Cloudflare DNS + CDN setup                                      |
| S30-04 | Cloudflare R2 bucket + upload integration                       |
| S30-05 | SSL renewal cron                                                |

### Sprint 31: Backups + Monitoring + Logging (Weeks 61–62)

| ID     | Work                                         |
| ------ | -------------------------------------------- |
| S31-01 | Daily PostgreSQL backup script (cron)        |
| S31-02 | Backup retention (7d / 4w / 3m)              |
| S31-03 | Log rotation (logrotate config)              |
| S31-04 | Server health monitoring (CPU, memory, disk) |
| S31-05 | Super Admin server health dashboard (live)   |
| S31-06 | Uptime alerting                              |

### Sprint 32: CI/CD + Staging → Production (Weeks 63–64)

| ID     | Work                                         |
| ------ | -------------------------------------------- |
| S32-01 | GitHub Actions: build → push → deploy to VPS |
| S32-02 | Staging environment on VPS subdomain         |
| S32-03 | Blue-green or rolling deploy script          |
| S32-04 | Post-deploy smoke tests                      |
| S32-05 | Rollback procedure documented                |

---

## PHASE 8 — LAUNCH

### Sprint 33: Pilot + Billing E2E (Weeks 65–66)

| ID     | Work                                                |
| ------ | --------------------------------------------------- |
| S33-01 | Onboarding flow (step-by-step tenant setup)         |
| S33-02 | Stripe + Razorpay production checkout               |
| S33-03 | 3 pilot tenants onboarded                           |
| S33-04 | User documentation + admin guide                    |
| S33-05 | Load test on Hostinger VPS (target: 500 concurrent) |

### Sprint 34: v1.0 Launch (Weeks 67–68)

| ID     | Work                                 |
| ------ | ------------------------------------ |
| S34-01 | Production launch checklist sign-off |
| S34-02 | Mobile app store submission          |
| S34-03 | Marketing site / landing page        |
| S34-04 | Support runbook + war room week 1    |
| S34-05 | v1.0 release tag + changelog         |

---

## Definition of Done (All Sprints)

- [ ] Code reviewed and merged to `main`
- [ ] Unit tests for services (>80% coverage)
- [ ] Integration tests for critical paths
- [ ] Swagger updated for new endpoints
- [ ] `tenantId` enforced on all tenant data
- [ ] Audit log on all write operations
- [ ] Dark mode verified on new UI
- [ ] Deployed to staging VPS and smoke tested

---

## Ceremonies

| Ceremony           | When             | Duration |
| ------------------ | ---------------- | -------- |
| Sprint Planning    | Bi-weekly Day 1  | 2h       |
| Daily Standup      | Daily            | 15m      |
| Backlog Refinement | Weekly           | 1h       |
| Sprint Review      | Bi-weekly Day 10 | 1h       |
| Retrospective      | Bi-weekly Day 10 | 45m      |

---

## Velocity Tracker

| Sprint | Phase      | Status         |
| ------ | ---------- | -------------- |
| 1      | Foundation | 🔄 In Progress |
| 2–34   | —          | ⏳ Planned     |

_Update after each retrospective._
