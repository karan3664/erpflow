import {
  Controller,
  Get,
  Patch,
  Param,
  Body,
  UseGuards,
  Post,
} from "@nestjs/common";
import { ApiTags, ApiBearerAuth } from "@nestjs/swagger";
import { PrismaService } from "../../prisma/prisma.service";
import { SubscriptionService } from "../subscription/subscription.service";
import { PlatformAuthGuard } from "../../common/guards/auth.guard";
import { AuditService } from "../audit/audit.service";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { HealthService } from "../health/health.service";
import { StorageService } from "../storage/storage.service";

@ApiTags("Platform")
@Controller({ path: "platform", version: "1" })
export class PlatformController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly subscriptionService: SubscriptionService,
    private readonly audit: AuditService,
    private readonly health: HealthService,
    private readonly storage: StorageService,
  ) {}

  @Get("dashboard")
  @UseGuards(PlatformAuthGuard)
  @ApiBearerAuth()
  async dashboard() {
    const metrics = await this.subscriptionService.getPlatformMetrics();
    const systemHealth = await this.health.serverMetrics();
    const storageStatus = this.storage.getStatus();
    return {
      ...metrics,
      systemHealth,
      storage: storageStatus,
    };
  }

  @Get("server-health")
  @UseGuards(PlatformAuthGuard)
  @ApiBearerAuth()
  serverHealth() {
    return this.health.serverMetrics();
  }

  @Get("tenants")
  @UseGuards(PlatformAuthGuard)
  @ApiBearerAuth()
  listTenants() {
    return this.prisma.tenant.findMany({
      include: {
        subscriptions: {
          where: { status: { in: ["TRIAL", "ACTIVE"] } },
          include: { plan: true },
          take: 1,
          orderBy: { createdAt: "desc" },
        },
        _count: { select: { users: true, branches: true } },
      },
      orderBy: { createdAt: "desc" },
    });
  }

  @Patch("tenants/:id/suspend")
  @UseGuards(PlatformAuthGuard)
  @ApiBearerAuth()
  async suspend(
    @Param("id") id: string,
    @CurrentUser() admin: { platformUserId: string },
  ) {
    const tenant = await this.prisma.tenant.update({
      where: { id },
      data: { status: "SUSPENDED" },
    });
    await this.audit.log({
      actorId: admin.platformUserId,
      actorType: "PLATFORM",
      tenantId: id,
      action: "TENANT_SUSPEND",
      resource: "tenant",
      resourceId: id,
    });
    return tenant;
  }

  @Patch("tenants/:id/activate")
  @UseGuards(PlatformAuthGuard)
  @ApiBearerAuth()
  async activate(
    @Param("id") id: string,
    @CurrentUser() admin: { platformUserId: string },
  ) {
    const tenant = await this.prisma.tenant.update({
      where: { id },
      data: { status: "ACTIVE" },
    });
    await this.audit.log({
      actorId: admin.platformUserId,
      actorType: "PLATFORM",
      tenantId: id,
      action: "TENANT_ACTIVATE",
      resource: "tenant",
      resourceId: id,
    });
    return tenant;
  }

  @Get("audit-logs")
  @UseGuards(PlatformAuthGuard)
  @ApiBearerAuth()
  auditLogs() {
    return this.prisma.auditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
    });
  }

  @Post("plans")
  @UseGuards(PlatformAuthGuard)
  @ApiBearerAuth()
  createPlan(@Body() body: Record<string, unknown>) {
    return this.prisma.plan.create({ data: body as never });
  }
}
