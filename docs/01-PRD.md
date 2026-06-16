# Product Requirements Document (PRD)

# Nexera Platform — Multi-Tenant SaaS ERP + CRM

**Version:** 1.0  
**Date:** June 2026  
**Status:** Approved for Development  
**Owner:** Platform Product Team

---

## 1. Executive Summary

Nexera Platform is an enterprise-grade, multi-tenant SaaS ERP + CRM solution designed to serve thousands of businesses globally. The platform enables a Super Admin to onboard unlimited client organizations, each operating in an isolated workspace with configurable subscriptions, modular feature access, and white-label branding.

**Target Market:** SMB to mid-market enterprises (50–5,000 employees) across manufacturing, distribution, services, and retail.

**Revenue Model:** Subscription SaaS — monthly, quarterly, yearly billing with module-based and usage-based pricing.

---

## 2. Problem Statement

Traditional ERP systems are:

- Expensive to deploy and maintain on-premise
- Monolithic — clients pay for unused modules
- Difficult to scale across multiple branches
- Lacking modern mobile-first workflows
- Poor at multi-company SaaS delivery

Nexera solves this by offering a cloud-native, modular, subscription-controlled ERP + CRM that scales from 5 users to 5,000+ per tenant.

---

## 3. Goals & Success Metrics

| Goal                 | KPI                          | Target (Year 1)    |
| -------------------- | ---------------------------- | ------------------ |
| Platform reliability | Uptime SLA                   | 99.9%              |
| Tenant onboarding    | Time to first login          | < 5 minutes        |
| Revenue              | MRR growth                   | 15% MoM            |
| Adoption             | Module attach rate           | 2.5 modules/tenant |
| Retention            | Net revenue retention        | > 110%             |
| Performance          | API p95 latency              | < 200ms            |
| Security             | Zero cross-tenant data leaks | 100%               |

---

## 4. User Personas

### 4.1 Super Admin (Platform Owner)

- Manages all tenants, billing, plans, and platform health
- Needs revenue dashboards, impersonation, and support tools

### 4.2 Client Admin (Tenant Owner)

- Purchases subscriptions, manages org structure, assigns roles
- Needs self-service billing and module marketplace

### 4.3 Branch Manager

- Operates day-to-day branch workflows, approvals, reports

### 4.4 Department Manager

- Manages team within a department, approves requests

### 4.5 Employee

- Uses assigned modules (CRM, inventory, HRMS, etc.) via web or mobile

---

## 5. System Hierarchy

```
SUPER ADMIN (Platform)
  └── CLIENT / TENANT (Organization)
        └── BRANCH (Location)
              └── DEPARTMENT (Team Unit)
                    └── USER (Employee)
```

---

## 6. Functional Requirements

### 6.1 Multi-Tenancy (FR-MT)

| ID       | Requirement                                                 | Priority |
| -------- | ----------------------------------------------------------- | -------- |
| FR-MT-01 | Schema-based tenant isolation in PostgreSQL                 | P0       |
| FR-MT-02 | Tenant middleware resolves tenant from subdomain/header/JWT | P0       |
| FR-MT-03 | Zero cross-tenant data access                               | P0       |
| FR-MT-04 | Per-tenant branding (logo, theme, domain)                   | P1       |
| FR-MT-05 | Automated tenant schema provisioning on signup              | P0       |
| FR-MT-06 | Tenant suspension without data deletion                     | P0       |

### 6.2 Authentication & Authorization (FR-AUTH)

| ID         | Requirement                                | Priority |
| ---------- | ------------------------------------------ | -------- |
| FR-AUTH-01 | Email/password login with bcrypt hashing   | P0       |
| FR-AUTH-02 | JWT access + refresh token rotation        | P0       |
| FR-AUTH-03 | OTP login (email/SMS)                      | P1       |
| FR-AUTH-04 | Email & mobile verification                | P0       |
| FR-AUTH-05 | Two-factor authentication (TOTP)           | P1       |
| FR-AUTH-06 | Forgot/reset password flow                 | P0       |
| FR-AUTH-07 | Session & device management                | P1       |
| FR-AUTH-08 | RBAC + permission-based access control     | P0       |
| FR-AUTH-09 | IP and device restrictions per tenant      | P2       |
| FR-AUTH-10 | Super Admin impersonation with audit trail | P1       |

### 6.3 Subscription Engine (FR-SUB)

| ID        | Requirement                                | Priority |
| --------- | ------------------------------------------ | -------- |
| FR-SUB-01 | Plans: trial, monthly, quarterly, yearly   | P0       |
| FR-SUB-02 | Limits: users, branches, storage, modules  | P0       |
| FR-SUB-03 | Module-based pricing (individual or suite) | P0       |
| FR-SUB-04 | Upgrade/downgrade with proration           | P1       |
| FR-SUB-05 | Auto-renewal via Stripe/Razorpay           | P0       |
| FR-SUB-06 | Expiry → restricted access, data retained  | P0       |
| FR-SUB-07 | Renewal notification (7/3/1 day)           | P0       |
| FR-SUB-08 | Usage metering (storage, API calls)        | P1       |
| FR-SUB-09 | Invoice generation for subscriptions       | P0       |

### 6.4 Module Catalog (FR-MOD)

Available modules (sell individually or as Full ERP Suite):

1. CRM — Leads, opportunities, pipeline, follow-ups
2. Sales — Quotations, orders, invoices, POS, commissions
3. Purchase — Vendors, POs, GRN, vendor comparison
4. Inventory — Products, warehouses, barcode, batch/serial tracking
5. Accounts — COA, journal entries, GST/VAT/TDS, financial reports
6. HRMS — Employees, attendance, leave, shifts, geo-attendance
7. Payroll — Salary processing integrated with HRMS
8. Manufacturing — BOM, production orders, MRP, shop floor
9. Service Management — Tickets, job cards, SLA, AMC
10. Asset Management — Assets, maintenance, depreciation
11. Project Management — Projects, tasks, milestones
12. Help Desk — Internal/external support tickets
13. Document Management — Upload, versioning, e-signature
14. Analytics & Reports — Dashboard builder, scheduled exports
15. Vendor Management — Vendor portal and lifecycle
16. Workflow Engine — Multi-level approvals, escalation
17. Notification Engine — Push, SMS, email, WhatsApp, in-app
18. API Management — Keys, rate limits, webhooks

### 6.5 Super Admin Dashboard (FR-SA)

Widgets: Total/Active/Expired clients, MRR, ARR, revenue, active users/branches, system health, storage usage, API usage, support tickets.

Actions: Create/suspend/activate clients, manage plans/pricing, impersonate, view all data, configure global settings, white-label defaults.

### 6.6 White Label (FR-WL)

Per tenant: logo, brand name, primary/secondary colors, custom domain (CNAME), email template customization.

### 6.7 Mobile App (FR-MOB)

Employee: attendance, leave, tasks, notifications  
Sales: leads, customers, quotations, orders, GPS tracking  
Service: tickets, job cards, photos, signatures  
Inventory: barcode/QR scan, stock check, transfers  
Manager: approvals, reports, KPIs  
Offline mode with background sync.

---

## 7. Non-Functional Requirements

### 7.1 Scalability

- Support 10,000+ tenants, 100,000+ concurrent users
- Horizontal API scaling via Kubernetes HPA
- Read replicas for reporting queries
- Redis caching for session and tenant context

### 7.2 Security

- TLS 1.3 everywhere
- AES-256 encryption at rest for sensitive fields
- OWASP Top 10 compliance
- Audit logs for all write operations
- SOC 2 readiness (access controls, logging, encryption)

### 7.3 Performance

- Page load < 2s (web)
- API p95 < 200ms for CRUD
- Mobile offline sync < 30s for 100 records

### 7.4 Availability

- 99.9% uptime SLA
- RPO: 1 hour, RTO: 4 hours
- Multi-AZ deployment on AWS

### 7.5 Compliance

- GDPR data export/deletion per tenant
- India GST compliance in Accounts module
- Data residency configuration (future)

---

## 8. Subscription Lifecycle

```
[Trial Start] → [Active] → [Renewal Due] → [Renewed / Expired]
                  ↓              ↓
              [Upgrade]    [Notifications]
                  ↓
              [Suspended] → [Cancelled] → [Data Retained 90 days]
```

**On Expiry:**

- Login allowed for admin only (billing page)
- All module access blocked
- Data retained per retention policy
- Automated renewal reminders at 7, 3, 1 days

---

## 9. Data Retention Policy

| State                | Retention                        |
| -------------------- | -------------------------------- |
| Active               | Indefinite                       |
| Expired (grace)      | 30 days full access restriction  |
| Cancelled            | 90 days data retention           |
| Deleted (on request) | 30-day soft delete → hard delete |

---

## 10. Out of Scope (v1.0)

- Multi-region active-active deployment
- Custom module builder (low-code)
- Marketplace for third-party plugins
- On-premise deployment option

---

## 11. Release Phases

| Phase   | Scope                                                         | Duration |
| ------- | ------------------------------------------------------------- | -------- |
| Phase 1 | Platform core: auth, tenancy, subscription, RBAC, Super Admin | 8 weeks  |
| Phase 2 | CRM + Sales + Inventory modules                               | 10 weeks |
| Phase 3 | Purchase + Accounts + HRMS                                    | 10 weeks |
| Phase 4 | Service + Manufacturing + Assets + Documents                  | 10 weeks |
| Phase 5 | Mobile app + offline sync                                     | 8 weeks  |
| Phase 6 | Analytics, workflow engine, API management                    | 8 weeks  |
| Phase 7 | Hardening, SOC 2 prep, production launch                      | 6 weeks  |

**Total:** ~60 weeks (can parallelize with 2 squads → ~36 weeks)

---

## 12. Acceptance Criteria (Platform Core)

- [ ] Super Admin can create a tenant; schema auto-provisioned
- [ ] Tenant admin can invite users up to subscription limit
- [ ] Subscription expiry blocks module access within 60 seconds
- [ ] Cross-tenant API call returns 403/404 (never leaks data)
- [ ] RBAC prevents unauthorized module access
- [ ] Audit log captures all admin and write actions
- [ ] Stripe/Razorpay webhook updates subscription status
- [ ] White-label logo appears on tenant login page
- [ ] Mobile app authenticates and syncs offline attendance records

---

## 13. Risks & Mitigations

| Risk                                   | Impact   | Mitigation                                              |
| -------------------------------------- | -------- | ------------------------------------------------------- |
| Schema-per-tenant migration complexity | High     | Automated migration runner per tenant; version tracking |
| Subscription billing edge cases        | Medium   | Idempotent webhooks; billing state machine              |
| Module scope creep                     | High     | Strict phase gates; MVP per module                      |
| Cross-tenant data leak                 | Critical | Middleware + integration tests + penetration testing    |

---

## 14. Glossary

| Term   | Definition                                       |
| ------ | ------------------------------------------------ |
| Tenant | A client organization with isolated data         |
| Schema | PostgreSQL namespace for tenant data isolation   |
| Module | A functional ERP/CRM feature set sold separately |
| MRR    | Monthly Recurring Revenue                        |
| ARR    | Annual Recurring Revenue                         |
| RBAC   | Role-Based Access Control                        |
| ABAC   | Attribute-Based Access Control                   |
