import { Module, NestModule } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { APP_INTERCEPTOR } from "@nestjs/core";
import { ThrottlerModule } from "@nestjs/throttler";
import { PrismaModule } from "./prisma/prisma.module";
import { AuthModule } from "./modules/auth/auth.module";
import { TenantModule } from "./modules/tenant/tenant.module";
import { SubscriptionModule } from "./modules/subscription/subscription.module";
import { AuditModule } from "./modules/audit/audit.module";
import { PlatformModule } from "./modules/platform/platform.module";
import { HealthModule } from "./modules/health/health.module";
import { UsersModule } from "./modules/users/users.module";
import { RolesModule } from "./modules/roles/roles.module";
import { BranchesModule } from "./modules/branches/branches.module";
import { CrmModule } from "./modules/crm/crm.module";
import { SalesModule } from "./modules/sales/sales.module";
import { InventoryModule } from "./modules/inventory/inventory.module";
import { PurchaseModule } from "./modules/purchase/purchase.module";
import { AccountsModule } from "./modules/accounts/accounts.module";
import { HrmsModule } from "./modules/hrms/hrms.module";
import { ServiceModule } from "./modules/service/service.module";
import { ManufacturingModule } from "./modules/manufacturing/manufacturing.module";
import { ProjectsModule } from "./modules/projects/projects.module";
import { DocumentsModule } from "./modules/documents/documents.module";
import { WorkflowModule } from "./modules/workflow/workflow.module";
import { MobileModule } from "./modules/mobile/mobile.module";
import { AnalyticsModule } from "./modules/analytics/analytics.module";
import { BrandingModule } from "./modules/branding/branding.module";
import { HelpdeskModule } from "./modules/helpdesk/helpdesk.module";
import { ApiMgmtModule } from "./modules/api-mgmt/api-mgmt.module";
import { StorageModule } from "./modules/storage/storage.module";
import { OnboardingModule } from "./modules/onboarding/onboarding.module";
import { BillingModule } from "./modules/billing/billing.module";
import { WebhooksModule } from "./modules/webhooks/webhooks.module";
import { LaunchModule } from "./modules/launch/launch.module";
import { AuditInterceptor } from "./modules/audit/audit.interceptor";
import { TenantContextInterceptor } from "./common/tenant/tenant.interceptor";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ThrottlerModule.forRoot([{ ttl: 60000, limit: 100 }]),
    PrismaModule,
    HealthModule,
    AuthModule,
    TenantModule,
    SubscriptionModule,
    AuditModule,
    PlatformModule,
    UsersModule,
    RolesModule,
    BranchesModule,
    CrmModule,
    SalesModule,
    InventoryModule,
    PurchaseModule,
    AccountsModule,
    HrmsModule,
    ServiceModule,
    ManufacturingModule,
    ProjectsModule,
    DocumentsModule,
    WorkflowModule,
    MobileModule,
    AnalyticsModule,
    BrandingModule,
    HelpdeskModule,
    ApiMgmtModule,
    StorageModule,
    OnboardingModule,
    BillingModule,
    WebhooksModule,
    LaunchModule,
  ],
  providers: [
    { provide: APP_INTERCEPTOR, useClass: AuditInterceptor },
    { provide: APP_INTERCEPTOR, useClass: TenantContextInterceptor },
  ],
})
export class AppModule implements NestModule {
  configure() {}
}
