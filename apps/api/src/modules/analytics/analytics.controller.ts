import { Controller, Get, Post, Body, Param, UseGuards } from "@nestjs/common";
import { ApiTags, ApiBearerAuth } from "@nestjs/swagger";
import { JwtAuthGuard } from "../../common/guards/auth.guard";
import { RbacGuard } from "../../common/guards/rbac.guard";
import { ModuleEntitlementGuard } from "../../common/guards/module-entitlement.guard";
import { RequireModule } from "../../common/decorators/module.decorator";
import { Permissions } from "../../common/decorators/permissions.decorator";
import { TenantId } from "../../common/decorators/current-user.decorator";
import { AnalyticsService } from "./analytics.service";

@ApiTags("Analytics")
@Controller({ path: "analytics", version: "1" })
@UseGuards(JwtAuthGuard, ModuleEntitlementGuard, RbacGuard)
@RequireModule("REPORTS")
@ApiBearerAuth()
export class AnalyticsController {
  constructor(private readonly analytics: AnalyticsService) {}

  @Get("kpis")
  @Permissions("reports:read:analytics")
  kpis(@TenantId() tenantId: string) {
    return this.analytics.kpis(tenantId!);
  }

  @Get("dashboards")
  @Permissions("reports:read:analytics")
  dashboards(@TenantId() tenantId: string) {
    return this.analytics.listDashboards(tenantId!);
  }

  @Post("dashboards")
  @Permissions("reports:write:analytics")
  createDashboard(
    @TenantId() tenantId: string,
    @Body() body: Record<string, unknown>,
  ) {
    return this.analytics.createDashboard(tenantId!, body as never);
  }

  @Get("reports")
  @Permissions("reports:read:analytics")
  reports(@TenantId() tenantId: string) {
    return this.analytics.listReports(tenantId!);
  }

  @Post("reports")
  @Permissions("reports:write:analytics")
  createReport(
    @TenantId() tenantId: string,
    @Body() body: Record<string, unknown>,
  ) {
    return this.analytics.createReport(tenantId!, body as never);
  }

  @Post("reports/:id/run")
  @Permissions("reports:write:analytics")
  runReport(@TenantId() tenantId: string, @Param("id") id: string) {
    return this.analytics.runReport(tenantId!, id);
  }

  @Post("reports/:id/schedule")
  @Permissions("reports:write:analytics")
  schedule(
    @TenantId() tenantId: string,
    @Param("id") id: string,
    @Body() body: { cron: string; recipients: string[] },
  ) {
    return this.analytics.scheduleReport(tenantId!, id, body);
  }
}
