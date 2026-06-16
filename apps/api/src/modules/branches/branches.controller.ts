import { Controller, Get, Post, Body, UseGuards } from "@nestjs/common";
import { ApiTags, ApiBearerAuth } from "@nestjs/swagger";
import { PrismaService } from "../../prisma/prisma.service";
import { JwtAuthGuard } from "../../common/guards/auth.guard";
import { RbacGuard } from "../../common/guards/rbac.guard";
import { Permissions } from "../../common/decorators/permissions.decorator";
import { TenantId } from "../../common/decorators/current-user.decorator";
import { SubscriptionService } from "../subscription/subscription.service";

@ApiTags("Branches")
@Controller({ path: "branches", version: "1" })
@UseGuards(JwtAuthGuard, RbacGuard)
@ApiBearerAuth()
export class BranchesController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly subscriptionService: SubscriptionService,
  ) {}

  @Get()
  @Permissions("admin:read:settings")
  list(@TenantId() tenantId: string) {
    return this.prisma.branch.findMany({
      where: { tenantId },
      include: { departments: true, _count: { select: { users: true } } },
    });
  }

  @Post()
  @Permissions("admin:write:settings")
  async create(
    @TenantId() tenantId: string,
    @Body()
    body: { name: string; code: string; address?: string; city?: string },
  ) {
    const sub = await this.subscriptionService.getActiveSubscription(tenantId!);
    const count = await this.prisma.branch.count({ where: { tenantId } });
    if (sub && count >= sub.plan.maxBranches) {
      throw new (await import("@nestjs/common")).ForbiddenException(
        "Branch limit reached",
      );
    }
    return this.prisma.branch.create({
      data: { tenantId: tenantId!, ...body },
    });
  }

  @Post("departments")
  @Permissions("admin:write:settings")
  createDept(
    @TenantId() tenantId: string,
    @Body() body: { branchId: string; name: string },
  ) {
    return this.prisma.department.create({
      data: { tenantId: tenantId!, branchId: body.branchId, name: body.name },
    });
  }
}
