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
import { RequireModule } from "../../common/decorators/module.decorator";
import { Permissions } from "../../common/decorators/permissions.decorator";
import {
  TenantId,
  CurrentUser,
} from "../../common/decorators/current-user.decorator";
import { HelpdeskService } from "./helpdesk.service";

@ApiTags("Helpdesk")
@Controller({ path: "helpdesk", version: "1" })
@UseGuards(JwtAuthGuard, ModuleEntitlementGuard, RbacGuard)
@RequireModule("HELPDESK")
@ApiBearerAuth()
export class HelpdeskController {
  constructor(private readonly helpdesk: HelpdeskService) {}

  @Get("dashboard")
  @Permissions("helpdesk:read:tickets")
  dashboard(@TenantId() tenantId: string) {
    return this.helpdesk.dashboard(tenantId!);
  }

  @Get("tickets")
  @Permissions("helpdesk:read:tickets")
  list(@TenantId() tenantId: string) {
    return this.helpdesk.listTickets(tenantId!);
  }

  @Post("tickets")
  @Permissions("helpdesk:write:tickets")
  create(@TenantId() tenantId: string, @Body() body: Record<string, unknown>) {
    return this.helpdesk.createTicket(tenantId!, body);
  }

  @Post("tickets/:id/replies")
  @Permissions("helpdesk:write:tickets")
  reply(
    @TenantId() tenantId: string,
    @CurrentUser() user: { userId: string },
    @Param("id") id: string,
    @Body() body: { body: string; isInternal?: boolean },
  ) {
    return this.helpdesk.addReply(tenantId!, id, user.userId, body);
  }

  @Patch("tickets/:id/resolve")
  @Permissions("helpdesk:write:tickets")
  resolve(@TenantId() tenantId: string, @Param("id") id: string) {
    return this.helpdesk.resolveTicket(tenantId!, id);
  }
}
