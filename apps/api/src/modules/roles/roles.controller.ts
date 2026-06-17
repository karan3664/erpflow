import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { RoleScope } from "@prisma/client";
import { JwtAuthGuard } from "../../common/guards/auth.guard";
import { RbacGuard } from "../../common/guards/rbac.guard";
import { Permissions } from "../../common/decorators/permissions.decorator";
import { TenantId } from "../../common/decorators/current-user.decorator";
import { RolesService } from "./roles.service";

@ApiTags("Roles")
@Controller({ path: "roles", version: "1" })
@UseGuards(JwtAuthGuard, RbacGuard)
@ApiBearerAuth()
export class RolesController {
  constructor(private readonly rolesService: RolesService) {}

  @Get()
  @Permissions("admin:read:users")
  list(@TenantId() tenantId: string) {
    return this.rolesService.list(tenantId!);
  }

  @Get("permissions")
  @Permissions("admin:read:users")
  permissions() {
    return this.rolesService.listPermissions();
  }

  @Post()
  @Permissions("admin:write:users")
  create(
    @TenantId() tenantId: string,
    @Body()
    body: {
      name: string;
      scope: RoleScope;
      permissionIds: string[];
    },
  ) {
    return this.rolesService.create(tenantId!, body);
  }

  @Patch(":id")
  @Permissions("admin:write:users")
  update(
    @TenantId() tenantId: string,
    @Param("id") id: string,
    @Body()
    body: {
      name?: string;
      scope?: RoleScope;
      permissionIds?: string[];
    },
  ) {
    return this.rolesService.update(tenantId!, id, body);
  }

  @Delete(":id")
  @Permissions("admin:write:users")
  remove(@TenantId() tenantId: string, @Param("id") id: string) {
    return this.rolesService.remove(tenantId!, id);
  }
}
