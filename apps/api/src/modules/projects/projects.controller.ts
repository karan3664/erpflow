import { Controller, Get, Post, Body, Param, UseGuards } from "@nestjs/common";
import { ApiTags, ApiBearerAuth } from "@nestjs/swagger";
import { JwtAuthGuard } from "../../common/guards/auth.guard";
import { RbacGuard } from "../../common/guards/rbac.guard";
import { ModuleEntitlementGuard } from "../../common/guards/module-entitlement.guard";
import { Permissions } from "../../common/decorators/permissions.decorator";
import { RequireModule } from "../../common/decorators/module.decorator";
import {
  TenantId,
  CurrentUser,
} from "../../common/decorators/current-user.decorator";
import { ProjectsService } from "./projects.service";

@ApiTags("Projects & Assets")
@Controller({ path: "projects", version: "1" })
@UseGuards(JwtAuthGuard, ModuleEntitlementGuard, RbacGuard)
@RequireModule("PROJECTS")
@ApiBearerAuth()
export class ProjectsController {
  constructor(private readonly projects: ProjectsService) {}

  @Get("dashboard")
  @Permissions("projects:read:projects")
  dashboard(@TenantId() tenantId: string) {
    return this.projects.dashboard(tenantId!);
  }

  @Get()
  @Permissions("projects:read:projects")
  list(@TenantId() tenantId: string) {
    return this.projects.listProjects(tenantId!);
  }

  @Post()
  @Permissions("projects:write:projects")
  create(@TenantId() tenantId: string, @Body() body: Record<string, unknown>) {
    return this.projects.createProject(tenantId!, body);
  }

  @Post(":id/tasks")
  @Permissions("projects:write:projects")
  addTask(
    @TenantId() tenantId: string,
    @Param("id") id: string,
    @Body() body: Record<string, unknown>,
  ) {
    return this.projects.addTask(tenantId!, id, body);
  }

  @Post(":id/milestones")
  @Permissions("projects:write:projects")
  addMilestone(
    @TenantId() tenantId: string,
    @Param("id") id: string,
    @Body() body: { title: string; targetDate: string },
  ) {
    return this.projects.addMilestone(tenantId!, id, body);
  }

  @Post(":id/members")
  @Permissions("projects:write:projects")
  addMember(
    @Param("id") id: string,
    @Body() body: { userId: string; role?: string },
  ) {
    return this.projects.addMember(id, body.userId, body.role);
  }

  @Post("time-entries")
  @Permissions("projects:write:projects")
  logTime(
    @TenantId() tenantId: string,
    @CurrentUser() user: { userId: string },
    @Body() body: Record<string, unknown>,
  ) {
    return this.projects.logTime(tenantId!, user.userId, body as never);
  }

  @Get("assets")
  @Permissions("projects:read:assets")
  listAssets(@TenantId() tenantId: string) {
    return this.projects.listAssets(tenantId!);
  }

  @Post("assets")
  @Permissions("projects:write:assets")
  createAsset(
    @TenantId() tenantId: string,
    @Body() body: Record<string, unknown>,
  ) {
    return this.projects.createAsset(tenantId!, body);
  }

  @Post("assets/:id/maintenance")
  @Permissions("projects:write:assets")
  scheduleMaintenance(
    @TenantId() tenantId: string,
    @Param("id") id: string,
    @Body()
    body: { scheduledDate: string; description?: string; cost?: number },
  ) {
    return this.projects.scheduleMaintenance(tenantId!, id, body);
  }

  @Post("assets/:id/depreciate")
  @Permissions("projects:write:assets")
  depreciate(@TenantId() tenantId: string, @Param("id") id: string) {
    return this.projects.runDepreciation(tenantId!, id);
  }
}
