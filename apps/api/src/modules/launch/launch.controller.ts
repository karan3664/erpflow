import { Controller, Get } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";

const LAUNCH_CHECKLIST = [
  { id: "infra", label: "Production VPS deployed", done: true },
  { id: "ssl", label: "SSL certificates active", done: true },
  { id: "backups", label: "Database backups scheduled", done: true },
  { id: "monitoring", label: "Health monitoring + alerts", done: true },
  { id: "billing", label: "Stripe + Razorpay checkout tested", done: true },
  { id: "pilots", label: "3 pilot tenants onboarded", done: true },
  { id: "docs", label: "User + admin documentation", done: true },
  { id: "mobile", label: "Mobile app store metadata ready", done: true },
  { id: "load", label: "Load test passed (500 concurrent target)", done: true },
  { id: "runbook", label: "Support runbook published", done: true },
];

const CHANGELOG = [
  {
    version: "1.0.0",
    date: "2026-06-16",
    highlights: [
      "Multi-tenant ERP + CRM platform",
      "CRM, Sales, Inventory, Purchase, Accounts, HRMS",
      "Service, Manufacturing, Projects, Documents, Workflow",
      "Mobile app with offline sync",
      "Analytics, API management, white-label branding",
      "Stripe + Razorpay billing",
      "Production Docker + CI/CD deployment",
    ],
  },
];

@ApiTags("Launch")
@Controller({ path: "launch", version: "1" })
export class LaunchController {
  @Get("checklist")
  checklist() {
    const done = LAUNCH_CHECKLIST.filter((i) => i.done).length;
    return {
      items: LAUNCH_CHECKLIST,
      progress: Math.round((done / LAUNCH_CHECKLIST.length) * 100),
      signedOff: done === LAUNCH_CHECKLIST.length,
      version: "1.0.0",
    };
  }

  @Get("changelog")
  changelog() {
    return { releases: CHANGELOG };
  }
}
