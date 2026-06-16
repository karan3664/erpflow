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
import {
  TenantId,
  CurrentUser,
} from "../../common/decorators/current-user.decorator";
import { WorkflowService } from "./workflow.service";

@ApiTags("Workflow & Notifications")
@Controller({ path: "workflow", version: "1" })
@UseGuards(JwtAuthGuard, ModuleEntitlementGuard, RbacGuard)
@RequireModule("WORKFLOW")
@ApiBearerAuth()
export class WorkflowController {
  constructor(private readonly workflow: WorkflowService) {}

  @Get("definitions")
  @Permissions("workflow:read:definitions")
  listDefinitions(@TenantId() tenantId: string) {
    return this.workflow.listDefinitions(tenantId!);
  }

  @Post("definitions")
  @Permissions("workflow:write:definitions")
  createDefinition(
    @TenantId() tenantId: string,
    @Body() body: Record<string, unknown>,
  ) {
    return this.workflow.createDefinition(tenantId!, body as never);
  }

  @Post("instances")
  @Permissions("workflow:write:instances")
  startInstance(
    @TenantId() tenantId: string,
    @CurrentUser() user: { userId: string },
    @Body() body: Record<string, unknown>,
  ) {
    return this.workflow.startInstance(tenantId!, {
      ...(body as object),
      requesterId: user.userId,
    } as never);
  }

  @Get("inbox")
  @Permissions("workflow:read:instances")
  inbox(@TenantId() tenantId: string, @CurrentUser() user: { userId: string }) {
    return this.workflow.inbox(tenantId!, user.userId);
  }

  @Patch("instances/:id/approve")
  @Permissions("workflow:approve:instances")
  approve(
    @TenantId() tenantId: string,
    @CurrentUser() user: { userId: string },
    @Param("id") id: string,
    @Body() body: { comments?: string },
  ) {
    return this.workflow.approve(tenantId!, id, user.userId, body.comments);
  }

  @Patch("instances/:id/reject")
  @Permissions("workflow:approve:instances")
  reject(
    @TenantId() tenantId: string,
    @CurrentUser() user: { userId: string },
    @Param("id") id: string,
    @Body() body: { comments?: string },
  ) {
    return this.workflow.reject(tenantId!, id, user.userId, body.comments);
  }

  @Get("notifications")
  @Permissions("workflow:read:instances")
  notifications(
    @TenantId() tenantId: string,
    @CurrentUser() user: { userId: string },
  ) {
    return this.workflow.listNotifications(tenantId!, user.userId);
  }

  @Patch("notifications/:id/read")
  @Permissions("workflow:read:instances")
  markRead(@CurrentUser() user: { userId: string }, @Param("id") id: string) {
    return this.workflow.markNotificationRead(user.userId, id);
  }

  @Get("notification-preferences")
  @Permissions("workflow:read:instances")
  preferences(@CurrentUser() user: { userId: string }) {
    return this.workflow.getPreferences(user.userId);
  }

  @Post("notification-preferences")
  @Permissions("workflow:write:instances")
  setPreference(
    @CurrentUser() user: { userId: string },
    @Body() body: { channel: string; enabled: boolean; topics?: string[] },
  ) {
    return this.workflow.setPreference(user.userId, body);
  }
}
