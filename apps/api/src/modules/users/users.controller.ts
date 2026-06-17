import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { UserStatus } from "@prisma/client";
import { PrismaService } from "../../prisma/prisma.service";
import { JwtAuthGuard } from "../../common/guards/auth.guard";
import { RbacGuard } from "../../common/guards/rbac.guard";
import { Permissions } from "../../common/decorators/permissions.decorator";
import {
  CurrentUser,
  TenantId,
} from "../../common/decorators/current-user.decorator";
import { SubscriptionService } from "../subscription/subscription.service";
import { UsersService } from "./users.service";

@ApiTags("Users")
@Controller({ path: "users", version: "1" })
@UseGuards(JwtAuthGuard, RbacGuard)
@ApiBearerAuth()
export class UsersController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly subscriptionService: SubscriptionService,
    private readonly usersService: UsersService,
  ) {}

  @Get()
  @Permissions("admin:read:users")
  list(@TenantId() tenantId: string) {
    return this.prisma.user.findMany({
      where: { tenantId },
      include: { role: true, branch: true, department: true },
      orderBy: { createdAt: "desc" },
    });
  }

  @Post("invite")
  @Permissions("admin:write:users")
  invite(
    @TenantId() tenantId: string,
    @Body()
    body: {
      email: string;
      firstName: string;
      lastName: string;
      roleId: string;
      password?: string;
    },
  ) {
    return this.usersService.invite(tenantId!, body);
  }

  @Patch(":id")
  @Permissions("admin:write:users")
  update(
    @TenantId() tenantId: string,
    @Param("id") id: string,
    @Body() body: { roleId?: string; status?: UserStatus },
  ) {
    return this.usersService.update(tenantId!, id, body);
  }

  @Get("roles")
  @Permissions("admin:read:users")
  roles(@TenantId() tenantId: string) {
    return this.prisma.role.findMany({
      where: { tenantId },
      include: { rolePermissions: { include: { permission: true } } },
    });
  }

  @Get("me")
  async me(@CurrentUser() user: { userId: string }) {
    const dbUser = await this.prisma.user.findUnique({
      where: { id: user.userId },
      include: {
        role: {
          include: { rolePermissions: { include: { permission: true } } },
        },
        tenant: { include: { branding: true } },
      },
    });
    if (!dbUser) return null;

    const subscription = await this.subscriptionService.getActiveSubscription(
      dbUser.tenantId,
    );
    const permissions = dbUser.role.rolePermissions.map(
      (rp) => rp.permission.slug,
    );

    return {
      ...dbUser,
      permissions,
      modules: subscription?.modules.map((m) => m.module.code) ?? [],
    };
  }
}
