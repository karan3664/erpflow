import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { PrismaService } from "../../prisma/prisma.service";
import { randomUUID } from "crypto";

@Injectable()
export class BillingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  isMockMode() {
    return (
      !this.config.get("STRIPE_SECRET_KEY") &&
      !this.config.get("RAZORPAY_KEY_SECRET")
    );
  }

  async createCheckout(
    tenantId: string,
    planCode: string,
    provider: "STRIPE" | "RAZORPAY",
  ) {
    const plan = await this.prisma.plan.findFirst({
      where: { code: planCode, isActive: true },
    });
    if (!plan) throw new BadRequestException("Invalid plan");
    if (plan.billingCycle === "TRIAL") {
      throw new BadRequestException("Cannot checkout trial plan");
    }

    const sessionId = randomUUID();
    const checkout = await this.prisma.billingCheckout.create({
      data: {
        tenantId,
        planId: plan.id,
        provider,
        amount: plan.basePrice,
        currency: "INR",
        externalSessionId: sessionId,
        metadata: { planCode, mock: this.isMockMode() },
      },
      include: { plan: true },
    });

    const checkoutUrl = this.isMockMode()
      ? `mock://checkout/${provider.toLowerCase()}/${sessionId}`
      : provider === "STRIPE"
        ? await this.createStripeSession(checkout, plan)
        : await this.createRazorpayOrder(checkout, plan);

    return {
      checkoutId: checkout.id,
      sessionId,
      provider,
      checkoutUrl,
      amount: Number(plan.basePrice),
      currency: "INR",
      plan: { code: plan.code, name: plan.name },
      mock: this.isMockMode(),
    };
  }

  private async createStripeSession(
    checkout: { id: string; externalSessionId: string | null },
    plan: { stripePriceId: string | null; name: string },
  ) {
    const priceId =
      plan.stripePriceId ?? this.config.get("STRIPE_DEFAULT_PRICE_ID");
    if (!priceId) {
      return `mock://checkout/stripe/${checkout.externalSessionId}`;
    }
    // Production: integrate Stripe Checkout Session API
    return `https://checkout.stripe.com/pay/${checkout.externalSessionId}`;
  }

  private async createRazorpayOrder(
    checkout: { id: string; externalSessionId: string | null },
    plan: { razorpayPlanId: string | null; name: string },
  ) {
    const planId =
      plan.razorpayPlanId ?? this.config.get("RAZORPAY_DEFAULT_PLAN_ID");
    if (!planId) {
      return `mock://checkout/razorpay/${checkout.externalSessionId}`;
    }
    return `https://razorpay.com/checkout/${checkout.externalSessionId}`;
  }

  async completeCheckout(sessionId: string, provider: "STRIPE" | "RAZORPAY") {
    const checkout = await this.prisma.billingCheckout.findFirst({
      where: { externalSessionId: sessionId, provider },
      include: { plan: { include: { planModules: true } } },
    });
    if (!checkout) throw new NotFoundException("Checkout not found");
    if (checkout.status === "COMPLETED") return checkout;

    await this.prisma.$transaction(async (tx) => {
      await tx.billingCheckout.update({
        where: { id: checkout.id },
        data: { status: "COMPLETED", completedAt: new Date() },
      });

      await tx.billingPayment.create({
        data: {
          tenantId: checkout.tenantId,
          checkoutId: checkout.id,
          provider,
          externalPaymentId: `pay_${sessionId}`,
          amount: checkout.amount,
          currency: checkout.currency,
          status: "succeeded",
        },
      });

      const sub = await tx.subscription.findFirst({
        where: {
          tenantId: checkout.tenantId,
          status: { in: ["TRIAL", "ACTIVE", "PAST_DUE"] },
        },
        orderBy: { createdAt: "desc" },
      });

      const endsAt = new Date();
      if (checkout.plan.billingCycle === "MONTHLY") {
        endsAt.setMonth(endsAt.getMonth() + 1);
      } else if (checkout.plan.billingCycle === "QUARTERLY") {
        endsAt.setMonth(endsAt.getMonth() + 3);
      } else if (checkout.plan.billingCycle === "YEARLY") {
        endsAt.setFullYear(endsAt.getFullYear() + 1);
      }

      if (sub) {
        await tx.subscription.update({
          where: { id: sub.id },
          data: {
            planId: checkout.planId,
            status: "ACTIVE",
            startsAt: new Date(),
            endsAt: checkout.plan.billingCycle === "LIFETIME" ? null : endsAt,
            trialEndsAt: null,
            autoRenew: true,
            ...(provider === "STRIPE"
              ? { stripeSubscriptionId: sessionId }
              : { razorpaySubscriptionId: sessionId }),
          },
        });
        await tx.subscriptionModule.deleteMany({
          where: { subscriptionId: sub.id },
        });
        const mods = await tx.planModule.findMany({
          where: { planId: checkout.planId },
        });
        if (mods.length) {
          await tx.subscriptionModule.createMany({
            data: mods.map((m) => ({
              subscriptionId: sub.id,
              moduleId: m.moduleId,
            })),
          });
        }
      } else {
        await tx.subscription.create({
          data: {
            tenantId: checkout.tenantId,
            planId: checkout.planId,
            status: "ACTIVE",
            startsAt: new Date(),
            endsAt: checkout.plan.billingCycle === "LIFETIME" ? null : endsAt,
            autoRenew: true,
            ...(provider === "STRIPE"
              ? { stripeSubscriptionId: sessionId }
              : { razorpaySubscriptionId: sessionId }),
          },
        });
      }

      await tx.tenant.update({
        where: { id: checkout.tenantId },
        data: { status: "ACTIVE" },
      });
    });

    return this.prisma.billingCheckout.findUnique({
      where: { id: checkout.id },
      include: { plan: true, payments: true },
    });
  }

  async listPayments(tenantId: string) {
    return this.prisma.billingPayment.findMany({
      where: { tenantId },
      orderBy: { createdAt: "desc" },
      take: 50,
    });
  }

  async simulateMockPayment(
    sessionId: string,
    provider: "STRIPE" | "RAZORPAY",
  ) {
    if (!this.isMockMode()) {
      throw new BadRequestException("Mock payments only in dev mode");
    }
    return this.completeCheckout(sessionId, provider);
  }
}
