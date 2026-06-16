import { Injectable, ForbiddenException } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";

@Injectable()
export class SubscriptionService {
  constructor(private readonly prisma: PrismaService) {}

  async getActiveSubscription(tenantId: string) {
    return this.prisma.subscription.findFirst({
      where: {
        tenantId,
        status: { in: ["TRIAL", "ACTIVE", "PAST_DUE"] },
      },
      include: {
        plan: true,
        modules: { include: { module: true } },
      },
      orderBy: { createdAt: "desc" },
    });
  }

  async checkEntitlement(
    tenantId: string,
    moduleCode: string,
  ): Promise<boolean> {
    const sub = await this.getActiveSubscription(tenantId);
    if (!sub) return false;
    if (sub.plan.isFullSuite) return true;
    return sub.modules.some((m) => m.module.code === moduleCode);
  }

  async enforceEntitlement(
    tenantId: string,
    moduleCode: string,
  ): Promise<void> {
    const ok = await this.checkEntitlement(tenantId, moduleCode);
    if (!ok) {
      throw new ForbiddenException({
        code: "MODULE_NOT_ENTITLED",
        message: `Module ${moduleCode} not in subscription`,
      });
    }
  }

  async enforceMobileAccess(tenantId: string): Promise<void> {
    const sub = await this.getActiveSubscription(tenantId);
    if (!sub) throw new ForbiddenException({ code: "SUBSCRIPTION_EXPIRED" });
    if (!sub.plan.mobileAccess) {
      throw new ForbiddenException({
        code: "MOBILE_NOT_ENTITLED",
        message: "Mobile access not included in subscription plan",
      });
    }
  }

  async enforceApiAccess(tenantId: string): Promise<void> {
    const sub = await this.getActiveSubscription(tenantId);
    if (!sub) throw new ForbiddenException({ code: "SUBSCRIPTION_EXPIRED" });
    if (!sub.plan.apiAccess) {
      throw new ForbiddenException({
        code: "API_NOT_ENTITLED",
        message: "API access not included in subscription plan",
      });
    }
  }

  async checkUserLimit(tenantId: string): Promise<void> {
    const sub = await this.getActiveSubscription(tenantId);
    if (!sub) throw new ForbiddenException({ code: "SUBSCRIPTION_EXPIRED" });
    const count = await this.prisma.user.count({
      where: { tenantId, status: "ACTIVE" },
    });
    if (count >= sub.plan.maxUsers) {
      throw new ForbiddenException({ code: "USER_LIMIT_REACHED" });
    }
  }

  async getPlatformMetrics() {
    const [totalTenants, activeTenants, expiredTenants, subscriptions] =
      await Promise.all([
        this.prisma.tenant.count(),
        this.prisma.tenant.count({ where: { status: "ACTIVE" } }),
        this.prisma.tenant.count({ where: { status: "EXPIRED" } }),
        this.prisma.subscription.findMany({
          where: { status: { in: ["ACTIVE", "TRIAL"] } },
          include: { plan: true },
        }),
      ]);

    const mrr = subscriptions.reduce((sum, s) => {
      const p = Number(s.plan.basePrice);
      if (s.plan.billingCycle === "YEARLY") return sum + p / 12;
      if (s.plan.billingCycle === "QUARTERLY") return sum + p / 3;
      if (s.plan.billingCycle === "LIFETIME") return sum;
      return sum + p;
    }, 0);

    const totalUsers = await this.prisma.user.count();
    const totalBranches = await this.prisma.branch.count();

    return {
      totalTenants,
      activeTenants,
      expiredTenants,
      mrr,
      arr: mrr * 12,
      totalUsers,
      totalBranches,
    };
  }

  async listModules() {
    return this.prisma.moduleCatalog.findMany({
      where: { isActive: true },
      orderBy: { code: "asc" },
    });
  }

  async listPlans() {
    return this.prisma.plan.findMany({
      where: { isActive: true },
      include: { planModules: { include: { module: true } } },
    });
  }
}
