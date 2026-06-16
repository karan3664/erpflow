import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  Query,
  UseGuards,
} from "@nestjs/common";
import { ApiTags, ApiBearerAuth } from "@nestjs/swagger";
import {
  JwtAuthGuard,
  PlatformAuthGuard,
} from "../../common/guards/auth.guard";
import { RbacGuard } from "../../common/guards/rbac.guard";
import { ModuleEntitlementGuard } from "../../common/guards/module-entitlement.guard";
import { Permissions } from "../../common/decorators/permissions.decorator";
import { RequireModule } from "../../common/decorators/module.decorator";
import {
  TenantId,
  CurrentUser,
} from "../../common/decorators/current-user.decorator";
import { CrmService } from "./crm.service";

@ApiTags("CRM")
@Controller({ path: "crm", version: "1" })
@UseGuards(JwtAuthGuard, ModuleEntitlementGuard, RbacGuard)
@RequireModule("CRM")
@ApiBearerAuth()
export class CrmController {
  constructor(private readonly crm: CrmService) {}

  @Get("dashboard")
  @Permissions("crm:read:leads")
  dashboard(@TenantId() tenantId: string) {
    return this.crm.crmDashboard(tenantId!);
  }

  @Get("leads")
  @Permissions("crm:read:leads")
  listLeads(@TenantId() tenantId: string) {
    return this.crm.listLeads(tenantId!);
  }

  @Post("leads")
  @Permissions("crm:write:leads")
  createLead(
    @TenantId() tenantId: string,
    @Body() body: Record<string, unknown>,
  ) {
    return this.crm.createLead(tenantId!, body);
  }

  @Patch("leads/:id")
  @Permissions("crm:write:leads")
  updateLead(
    @TenantId() tenantId: string,
    @Param("id") id: string,
    @Body() body: Record<string, unknown>,
  ) {
    return this.crm.updateLead(tenantId!, id, body);
  }

  @Post("leads/:id/convert")
  @Permissions("crm:write:leads")
  convertLead(@TenantId() tenantId: string, @Param("id") id: string) {
    return this.crm.convertLead(tenantId!, id);
  }

  @Get("enquiries")
  @Permissions("crm:read:leads")
  listEnquiries(@TenantId() tenantId: string) {
    return this.crm.listEnquiries(tenantId!);
  }

  @Post("enquiries")
  @Permissions("crm:write:leads")
  createEnquiry(
    @TenantId() tenantId: string,
    @Body() body: Record<string, unknown>,
  ) {
    return this.crm.createEnquiry(tenantId!, body);
  }

  @Get("pipeline/stages")
  @Permissions("crm:read:leads")
  listStages(@TenantId() tenantId: string) {
    return this.crm.listStages(tenantId!);
  }

  @Get("pipeline/board")
  @Permissions("crm:read:leads")
  pipelineBoard(@TenantId() tenantId: string) {
    return this.crm.pipelineBoard(tenantId!);
  }

  @Get("pipeline/analytics")
  @Permissions("crm:read:leads")
  pipelineAnalytics(@TenantId() tenantId: string) {
    return this.crm.pipelineAnalytics(tenantId!);
  }

  @Get("opportunities")
  @Permissions("crm:read:leads")
  listOpportunities(@TenantId() tenantId: string) {
    return this.crm.listOpportunities(tenantId!);
  }

  @Post("opportunities")
  @Permissions("crm:write:leads")
  createOpportunity(
    @TenantId() tenantId: string,
    @Body() body: Record<string, unknown>,
  ) {
    return this.crm.createOpportunity(tenantId!, body);
  }

  @Patch("opportunities/:id/stage")
  @Permissions("crm:write:leads")
  moveOpportunity(
    @TenantId() tenantId: string,
    @Param("id") id: string,
    @Body() body: { stageId: string },
  ) {
    return this.crm.moveOpportunity(tenantId!, id, body.stageId);
  }

  @Get("activities")
  @Permissions("crm:read:leads")
  listActivities(
    @TenantId() tenantId: string,
    @Query("leadId") leadId?: string,
    @Query("opportunityId") opportunityId?: string,
  ) {
    return this.crm.listActivities(tenantId!, { leadId, opportunityId });
  }

  @Post("activities")
  @Permissions("crm:write:leads")
  createActivity(
    @TenantId() tenantId: string,
    @CurrentUser() user: { userId: string },
    @Body() body: Record<string, unknown>,
  ) {
    return this.crm.createActivity(tenantId!, user.userId, body);
  }

  @Patch("activities/:id/complete")
  @Permissions("crm:write:leads")
  completeActivity(@TenantId() tenantId: string, @Param("id") id: string) {
    return this.crm.completeActivity(tenantId!, id);
  }

  @Get("scoring-rules")
  @Permissions("crm:read:leads")
  listScoringRules(@TenantId() tenantId: string) {
    return this.crm.listScoringRules(tenantId!);
  }

  @Post("scoring-rules")
  @Permissions("crm:write:leads")
  createScoringRule(
    @TenantId() tenantId: string,
    @Body() body: Record<string, unknown>,
  ) {
    return this.crm.createScoringRule(tenantId!, body);
  }

  @Get("assignment-rules")
  @Permissions("crm:read:leads")
  listAssignmentRules(@TenantId() tenantId: string) {
    return this.crm.listAssignmentRules(tenantId!);
  }

  @Post("assignment-rules")
  @Permissions("crm:write:leads")
  createAssignmentRule(
    @TenantId() tenantId: string,
    @Body() body: Record<string, unknown>,
  ) {
    return this.crm.createAssignmentRule(tenantId!, body);
  }

  @Get("communications")
  @Permissions("crm:read:leads")
  listCommunications(@TenantId() tenantId: string) {
    return this.crm.listCommunications(tenantId!);
  }

  @Post("communications/whatsapp")
  @Permissions("crm:write:leads")
  sendWhatsApp(
    @TenantId() tenantId: string,
    @Body() body: Record<string, unknown>,
  ) {
    return this.crm.sendWhatsApp(tenantId!, body as never);
  }

  @Post("communications/email")
  @Permissions("crm:write:leads")
  logEmail(
    @TenantId() tenantId: string,
    @Body() body: Record<string, unknown>,
  ) {
    return this.crm.logCommunication(tenantId!, {
      ...body,
      channel: "EMAIL",
      direction: "OUTBOUND",
    });
  }
}
