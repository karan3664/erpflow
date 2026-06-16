import {
  Injectable,
  NotFoundException,
  BadRequestException,
  UnauthorizedException,
} from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { BrandingService } from "../branding/branding.service";
import * as bcrypt from "bcrypt";
import { createHash, randomBytes } from "crypto";

@Injectable()
export class ApiMgmtService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly branding: BrandingService,
  ) {}

  async listKeys(tenantId: string) {
    return this.prisma.apiKey.findMany({
      where: { tenantId },
      select: {
        id: true,
        name: true,
        keyPrefix: true,
        scopes: true,
        rateLimitPerMin: true,
        lastUsedAt: true,
        expiresAt: true,
        isActive: true,
        createdAt: true,
      },
    });
  }

  async createKey(
    tenantId: string,
    data: { name: string; scopes?: string[]; rateLimitPerMin?: number },
  ) {
    const plainKey = `erp_live_${randomBytes(24).toString("hex")}`;
    const keyPrefix = plainKey.slice(0, 16);
    const keyHash = await bcrypt.hash(plainKey, 10);
    const record = await this.prisma.apiKey.create({
      data: {
        tenantId,
        name: data.name,
        keyPrefix,
        keyHash,
        scopes: data.scopes ?? ["read"],
        rateLimitPerMin: data.rateLimitPerMin ?? 60,
      },
    });
    return { ...record, plainKey };
  }

  async rotateKey(tenantId: string, keyId: string) {
    const existing = await this.prisma.apiKey.findFirst({
      where: { id: keyId, tenantId },
    });
    if (!existing) throw new NotFoundException("API key not found");
    await this.prisma.apiKey.update({
      where: { id: keyId },
      data: { isActive: false },
    });
    return this.createKey(tenantId, {
      name: `${existing.name} (rotated)`,
      scopes: existing.scopes as string[],
      rateLimitPerMin: existing.rateLimitPerMin,
    });
  }

  async revokeKey(tenantId: string, keyId: string) {
    const key = await this.prisma.apiKey.findFirst({
      where: { id: keyId, tenantId },
    });
    if (!key) throw new NotFoundException("API key not found");
    return this.prisma.apiKey.update({
      where: { id: keyId },
      data: { isActive: false },
    });
  }

  async validateApiKey(plainKey: string) {
    const prefix = plainKey.slice(0, 16);
    const keys = await this.prisma.apiKey.findMany({
      where: { keyPrefix: prefix, isActive: true },
    });
    for (const key of keys) {
      if (await bcrypt.compare(plainKey, key.keyHash)) {
        if (key.expiresAt && key.expiresAt < new Date()) {
          throw new UnauthorizedException("API key expired");
        }
        await this.checkRateLimit(key.tenantId, key.id, key.rateLimitPerMin);
        await this.prisma.apiKey.update({
          where: { id: key.id },
          data: { lastUsedAt: new Date() },
        });
        return key;
      }
    }
    throw new UnauthorizedException("Invalid API key");
  }

  async checkRateLimit(tenantId: string, apiKeyId: string, limit: number) {
    const since = new Date(Date.now() - 60_000);
    const count = await this.prisma.apiUsageRecord.count({
      where: { tenantId, apiKeyId, createdAt: { gte: since } },
    });
    if (count >= limit) {
      throw new BadRequestException({
        code: "RATE_LIMIT_EXCEEDED",
        message: `Rate limit of ${limit}/min exceeded`,
      });
    }
  }

  async logUsage(
    tenantId: string,
    apiKeyId: string | null,
    endpoint: string,
    method: string,
    statusCode: number,
    durationMs = 0,
  ) {
    return this.prisma.apiUsageRecord.create({
      data: { tenantId, apiKeyId, endpoint, method, statusCode, durationMs },
    });
  }

  async usageDashboard(tenantId: string) {
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const [total, errors, byEndpoint] = await Promise.all([
      this.prisma.apiUsageRecord.count({
        where: { tenantId, createdAt: { gte: since } },
      }),
      this.prisma.apiUsageRecord.count({
        where: {
          tenantId,
          createdAt: { gte: since },
          statusCode: { gte: 400 },
        },
      }),
      this.prisma.apiUsageRecord.groupBy({
        by: ["endpoint"],
        where: { tenantId, createdAt: { gte: since } },
        _count: { id: true },
        orderBy: { _count: { id: "desc" } },
        take: 10,
      }),
    ]);
    return {
      last24h: { total, errors, errorRate: total ? errors / total : 0 },
      topEndpoints: byEndpoint.map((e) => ({
        endpoint: e.endpoint,
        count: e._count.id,
      })),
    };
  }

  async listWebhooks(tenantId: string) {
    return this.prisma.webhookSubscription.findMany({
      where: { tenantId },
      include: { deliveries: { take: 5, orderBy: { createdAt: "desc" } } },
    });
  }

  async createWebhook(
    tenantId: string,
    data: { url: string; events: string[] },
  ) {
    const secret = randomBytes(32).toString("hex");
    const encrypted = this.branding.encryptField(secret);
    return this.prisma.webhookSubscription.create({
      data: {
        tenantId,
        url: data.url,
        events: data.events,
        secret: encrypted,
      },
    });
  }

  async deliverWebhook(
    tenantId: string,
    subscriptionId: string,
    event: string,
    payload: object,
  ) {
    const sub = await this.prisma.webhookSubscription.findFirst({
      where: { id: subscriptionId, tenantId, isActive: true },
    });
    if (!sub) throw new NotFoundException("Webhook not found");

    if (sub.url.startsWith("mock://")) {
      return this.prisma.webhookDelivery.create({
        data: {
          subscriptionId: sub.id,
          event,
          payload,
          status: "DELIVERED",
          attempts: 1,
          responseCode: 200,
          lastAttemptAt: new Date(),
        },
      });
    }

    const delivery = await this.prisma.webhookDelivery.create({
      data: {
        subscriptionId: sub.id,
        event,
        payload,
        status: "PENDING",
      },
    });

    try {
      const signature = createHash("sha256")
        .update(JSON.stringify(payload))
        .digest("hex");
      const res = await fetch(sub.url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-ERPFlow-Event": event,
          "X-ERPFlow-Signature": signature,
        },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(5000),
      });
      return this.prisma.webhookDelivery.update({
        where: { id: delivery.id },
        data: {
          status: res.ok ? "DELIVERED" : "FAILED",
          attempts: 1,
          responseCode: res.status,
          lastAttemptAt: new Date(),
        },
      });
    } catch {
      return this.prisma.webhookDelivery.update({
        where: { id: delivery.id },
        data: {
          status: "FAILED",
          attempts: 1,
          lastAttemptAt: new Date(),
        },
      });
    }
  }

  async triggerTestEvent(tenantId: string, subscriptionId: string) {
    return this.deliverWebhook(tenantId, subscriptionId, "test.ping", {
      message: "ERPFlow webhook test",
      tenantId,
      at: new Date().toISOString(),
    });
  }
}
