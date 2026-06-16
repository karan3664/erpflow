import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import Redis from "ioredis";
import { PrismaService } from "../../prisma/prisma.service";
import * as fs from "fs";
import * as os from "os";

@Injectable()
export class HealthService {
  private redis: Redis | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {
    const redisUrl = this.config.get<string>("REDIS_URL");
    if (redisUrl) {
      this.redis = new Redis(redisUrl, {
        maxRetriesPerRequest: 1,
        connectTimeout: 2000,
      });
    }
  }

  live() {
    return {
      status: "ok",
      service: "nexera-api",
      timestamp: new Date().toISOString(),
    };
  }

  async ready() {
    const checks: Record<string, { status: string; latencyMs?: number }> = {};

    const dbStart = Date.now();
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      checks.database = { status: "up", latencyMs: Date.now() - dbStart };
    } catch {
      checks.database = { status: "down", latencyMs: Date.now() - dbStart };
    }

    if (this.redis) {
      const redisStart = Date.now();
      try {
        await this.redis.ping();
        checks.redis = { status: "up", latencyMs: Date.now() - redisStart };
      } catch {
        checks.redis = { status: "down", latencyMs: Date.now() - redisStart };
      }
    } else {
      checks.redis = { status: "skipped" };
    }

    const allUp = Object.values(checks).every(
      (c) => c.status === "up" || c.status === "skipped",
    );

    return {
      status: allUp ? "ready" : "degraded",
      checks,
      timestamp: new Date().toISOString(),
    };
  }

  async serverMetrics() {
    const mem = process.memoryUsage();
    const totalMem = os.totalmem();
    const freeMem = os.freemem();
    const load = os.loadavg();

    let disk: { path: string; freeGb: number; totalGb: number } | null = null;
    try {
      const stats = fs.statfsSync(process.cwd());
      const total = stats.blocks * stats.bsize;
      const free = stats.bfree * stats.bsize;
      disk = {
        path: process.cwd(),
        freeGb: Math.round((free / 1024 ** 3) * 10) / 10,
        totalGb: Math.round((total / 1024 ** 3) * 10) / 10,
      };
    } catch {
      disk = null;
    }

    const ready = await this.ready();

    return {
      status: ready.status === "ready" ? "healthy" : "degraded",
      hostname: os.hostname(),
      platform: os.platform(),
      cpu: {
        cores: os.cpus().length,
        load1m: load[0],
        load5m: load[1],
        load15m: load[2],
      },
      memory: {
        heapUsedMb: Math.round(mem.heapUsed / 1024 / 1024),
        heapTotalMb: Math.round(mem.heapTotal / 1024 / 1024),
        rssMb: Math.round(mem.rss / 1024 / 1024),
        systemFreeMb: Math.round(freeMem / 1024 / 1024),
        systemTotalMb: Math.round(totalMem / 1024 / 1024),
      },
      disk,
      uptimeSeconds: Math.round(process.uptime()),
      dependencies: ready.checks,
      timestamp: new Date().toISOString(),
    };
  }
}
