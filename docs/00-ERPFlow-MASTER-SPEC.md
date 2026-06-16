# ERPFlow SaaS — Master Specification

**Project Name:** ERPFlow SaaS  
**Codename (repo):** nexera-platform  
**Version:** 2.0  
**Hosting Target:** Hostinger VPS (primary)

---

## Vision

Enterprise-grade Multi-Tenant ERP + CRM SaaS — Zoho + ERPNext + Odoo + HubSpot combined. Sold to unlimited businesses on subscription. Production-ready, white-label, Hostinger VPS optimized.

---

## Business Model

| Actor                | Capabilities                                                 |
| -------------------- | ------------------------------------------------------------ |
| **Super Admin**      | Owns platform, all clients, revenue, plans, modules, support |
| **Client**           | Dedicated workspace, data, users, branding, subscription     |
| **Purchase options** | Full ERP Package OR Individual Modules                       |

**Subscription controls:** Users, Branches, Storage, Modules, Mobile Access, API Access

---

## Deployment Stack (Hostinger VPS)

| Component       | Technology              |
| --------------- | ----------------------- |
| Hosting         | Hostinger VPS           |
| Containers      | Docker + Docker Compose |
| Reverse Proxy   | Nginx                   |
| SSL             | Let's Encrypt (Certbot) |
| CDN             | Cloudflare              |
| Storage         | Cloudflare R2 or AWS S3 |
| Process Manager | PM2 (Node.js apps)      |
| Database        | PostgreSQL              |
| Cache / Queues  | Redis + BullMQ          |
| Backups         | Automatic daily backup  |
| Logs            | Log rotation enabled    |

---

## Monorepo Structure (Turborepo)

```
apps/
  web/       # Client portal (Next.js 15)
  admin/     # Super Admin (Next.js 15)
  mobile/    # React Native + Expo
  api/       # NestJS
packages/
  ui/        # ShadCN design system
  types/     # Shared TypeScript types
  auth/      # Auth utilities, JWT helpers
  permissions/ # RBAC constants & helpers
  sdk/       # API client SDK
  utils/     # Shared utilities
  database/  # Prisma schema
```

---

## Design System

**Style reference:** Linear, Stripe, Vercel, Notion

| Token           | Value     |
| --------------- | --------- |
| Primary         | `#2563EB` |
| Secondary       | `#0F172A` |
| Success         | `#22C55E` |
| Warning         | `#F59E0B` |
| Danger          | `#EF4444` |
| Background      | `#FFFFFF` |
| Dark Background | `#0F172A` |
| Sidebar         | `#111827` |
| Cards           | `#FFFFFF` |

**Requirements:** Complete dark mode, theme switcher, persisted preferences.

---

## Multi-Tenancy

**Architecture:** `tenant_id` on every tenant-scoped table + middleware/guards/filters.

- Tenant Middleware → Tenant Context → Tenant Guard → Tenant Filters
- Zero cross-tenant data access
- White-label per tenant (logo, name, theme, domain, email templates, login screen)

---

## User Hierarchy

Super Admin → Client Admin → Branch Manager → Department Manager → Employee → Field Staff

---

## Module Marketplace

CRM, Sales, Inventory, Stock, Purchase, Accounts, HRMS, Payroll, Manufacturing, Service, Projects, Assets, Reports, Analytics, Helpdesk, Document Management, Notification Engine, Workflow Engine

---

## Subscription Plans

Trial, Monthly, Quarterly, Yearly, **Lifetime**

Controls: Users, Branches, Storage, Modules, Mobile Users, API Access

---

## Super Admin Modules

Dashboard, Clients, Subscriptions, Revenue, Modules, Plans, Support Tickets, Audit Logs, White Label, System Settings, Analytics, Reports, Notifications

**Dashboard KPIs:** Total/Active/Expired clients, MRR, ARR, revenue, users, branches, storage, server health (CPU, memory, DB)

---

## Security

JWT, Refresh Tokens, RBAC, MFA, OTP, Device/Session management, IP restrictions, Audit logs, Encryption

---

## Output Artifacts (docs/)

| #   | Document                        |
| --- | ------------------------------- |
| 00  | ERPFlow Master Spec (this file) |
| 01  | PRD                             |
| 02  | System Architecture             |
| 03  | Database ERD                    |
| 04  | Folder Structure                |
| 05  | API Design                      |
| 06  | Authentication                  |
| 07  | Subscription Engine             |
| 08  | Backend Architecture            |
| 09  | Frontend Architecture           |
| 10  | Mobile Architecture             |
| 11  | RBAC                            |
| 12  | Audit System                    |
| 13  | DevOps (AWS legacy)             |
| 14  | Development Roadmap             |
| 15  | **Complete Sprint Planning**    |
| 16  | UI Design System                |
| 17  | Hostinger VPS Deployment Guide  |
| 18  | Security Architecture           |
| 19  | CI/CD Pipeline                  |

---

## Architecture Decision: tenant_id vs schema-per-tenant

| Approach                  | ERPFlow Target  | Notes                                       |
| ------------------------- | --------------- | ------------------------------------------- |
| `tenant_id` row isolation | **Primary**     | Simpler Hostinger VPS ops, single migration |
| Schema-per-tenant         | Legacy scaffold | Migrate in Sprint 2–3 if needed             |

All new tables MUST include `tenantId` with composite indexes.
