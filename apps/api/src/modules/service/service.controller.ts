import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  UseGuards,
} from "@nestjs/common";
import { ApiTags, ApiBearerAuth } from "@nestjs/swagger";
import { JwtAuthGuard } from "../../common/guards/auth.guard";
import { RbacGuard } from "../../common/guards/rbac.guard";
import { ModuleEntitlementGuard } from "../../common/guards/module-entitlement.guard";
import { Permissions } from "../../common/decorators/permissions.decorator";
import { RequireModule } from "../../common/decorators/module.decorator";
import { TenantId } from "../../common/decorators/current-user.decorator";
import { ServiceService } from "./service.service";

@ApiTags("Service")
@Controller({ path: "service", version: "1" })
@UseGuards(JwtAuthGuard, ModuleEntitlementGuard, RbacGuard)
@RequireModule("SERVICE")
@ApiBearerAuth()
export class ServiceController {
  constructor(private readonly service: ServiceService) {}

  @Get("dashboard")
  @Permissions("service:read:tickets")
  dashboard(@TenantId() tenantId: string) {
    return this.service.dashboard(tenantId!);
  }

  @Get("kanban")
  @Permissions("service:read:tickets")
  kanban(@TenantId() tenantId: string) {
    return this.service.kanban(tenantId!);
  }

  @Get("tickets")
  @Permissions("service:read:tickets")
  listTickets(@TenantId() tenantId: string) {
    return this.service.listTickets(tenantId!);
  }

  @Post("tickets")
  @Permissions("service:write:tickets")
  createTicket(
    @TenantId() tenantId: string,
    @Body() body: Record<string, unknown>,
  ) {
    return this.service.createTicket(tenantId!, body);
  }

  @Patch("tickets/:id/assign")
  @Permissions("service:write:tickets")
  assign(
    @TenantId() tenantId: string,
    @Param("id") id: string,
    @Body() body: { technicianId: string },
  ) {
    return this.service.assignTechnician(tenantId!, id, body.technicianId);
  }

  @Post("tickets/:id/job-cards")
  @Permissions("service:write:tickets")
  createJobCard(
    @TenantId() tenantId: string,
    @Param("id") id: string,
    @Body() body: { technicianId?: string; notes?: string },
  ) {
    return this.service.createJobCard(tenantId!, id, body);
  }

  @Patch("job-cards/:id/start")
  @Permissions("service:write:tickets")
  startJobCard(@TenantId() tenantId: string, @Param("id") id: string) {
    return this.service.startJobCard(tenantId!, id);
  }

  @Post("tickets/:id/request-otp")
  @Permissions("service:write:tickets")
  requestOtp(@TenantId() tenantId: string, @Param("id") id: string) {
    return this.service.requestCompletionOtp(tenantId!, id);
  }

  @Post("tickets/:id/complete")
  @Permissions("service:write:tickets")
  complete(
    @TenantId() tenantId: string,
    @Param("id") id: string,
    @Body() body: { otp: string; signature?: string },
  ) {
    return this.service.completeTicket(tenantId!, id, body);
  }

  @Get("sla-rules")
  @Permissions("service:read:tickets")
  listSla(@TenantId() tenantId: string) {
    return this.service.listSlaRules(tenantId!);
  }

  @Post("sla-rules")
  @Permissions("service:write:tickets")
  createSla(
    @TenantId() tenantId: string,
    @Body() body: Record<string, unknown>,
  ) {
    return this.service.createSlaRule(tenantId!, body);
  }

  @Get("amc")
  @Permissions("service:read:tickets")
  listAmc(@TenantId() tenantId: string) {
    return this.service.listAmcContracts(tenantId!);
  }

  @Post("amc")
  @Permissions("service:write:tickets")
  createAmc(
    @TenantId() tenantId: string,
    @Body() body: Record<string, unknown>,
  ) {
    return this.service.createAmcContract(tenantId!, body);
  }
}
