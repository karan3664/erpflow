import { Controller, Get, Post, Body, UseGuards } from "@nestjs/common";
import { ApiTags, ApiBearerAuth } from "@nestjs/swagger";
import { PrismaService } from "../../prisma/prisma.service";
import { JwtAuthGuard } from "../../common/guards/auth.guard";
import { RbacGuard } from "../../common/guards/rbac.guard";
import { Permissions } from "../../common/decorators/permissions.decorator";
import {
  TenantId,
  CurrentUser,
} from "../../common/decorators/current-user.decorator";
import { SubscriptionService } from "../subscription/subscription.service";
import * as bcrypt from "bcrypt";

@ApiTags("Users")
@Controller({ path: "users", version: "1" })
@UseGuards(JwtAuthGuard, RbacGuard)
@ApiBearerAuth()
export class UsersController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly subscriptionService: SubscriptionService,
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
  async invite(
    @TenantId() tenantId: string,
    @Body()
    body: {
      email: string;
      firstName: string;
      lastName: string;
      roleId: string;
      password: string;
    },
  ) {
    await this.subscriptionService.checkUserLimit(tenantId!);
    const passwordHash = await bcrypt.hash(body.password, 12);
    return this.prisma.user.create({
      data: {
        tenantId: tenantId!,
        email: body.email,
        firstName: body.firstName,
        lastName: body.lastName,
        roleId: body.roleId,
        passwordHash,
      },
    });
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
    return this.prisma.user.findUnique({
      where: { id: user.userId },
      include: { role: true, tenant: { include: { branding: true } } },
    });
  }
}
