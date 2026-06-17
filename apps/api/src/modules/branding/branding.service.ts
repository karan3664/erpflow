import { Injectable, NotFoundException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../../prisma/prisma.service";
import {
  createCipheriv,
  createDecipheriv,
  randomBytes,
  scryptSync,
} from "crypto";

const ENC_KEY = scryptSync(
  process.env.FIELD_ENCRYPTION_KEY ?? "erpflow-dev-encryption-key",
  "salt",
  32,
);

@Injectable()
export class BrandingService {
  constructor(private readonly prisma: PrismaService) {}

  async getBranding(tenantId: string) {
    let branding = await this.prisma.tenantBranding.findUnique({
      where: { tenantId },
    });
    if (!branding) {
      branding = await this.prisma.tenantBranding.create({
        data: { tenantId },
      });
    }
    const domains = await this.prisma.tenantDomain.findMany({
      where: { tenantId },
    });
    return { ...branding, domains };
  }

  async updateBranding(tenantId: string, data: Record<string, unknown>) {
    return this.prisma.tenantBranding.upsert({
      where: { tenantId },
      create: { tenantId, ...(data as object) },
      update: data as object,
    });
  }

  async updateEmailTemplate(
    tenantId: string,
    templateKey: string,
    content: { subject: string; body: string },
  ) {
    const branding = await this.getBranding(tenantId);
    const templates =
      (branding.emailTemplates as Record<string, unknown>) ?? {};
    templates[templateKey] = content;
    return this.prisma.tenantBranding.update({
      where: { tenantId },
      data: { emailTemplates: templates as Prisma.InputJsonValue },
    });
  }

  async addDomain(tenantId: string, domain: string) {
    return this.prisma.tenantDomain.create({
      data: {
        tenantId,
        domain,
        status: "PENDING",
        dnsRecords: [
          { type: "CNAME", name: domain, value: `${tenantId}.erpflow.io` },
          {
            type: "TXT",
            name: `_erpflow.${domain}`,
            value: `verify=${tenantId}`,
          },
        ],
      },
    });
  }

  async verifyDomain(tenantId: string, domainId: string) {
    const record = await this.prisma.tenantDomain.findFirst({
      where: { id: domainId, tenantId },
    });
    if (!record) throw new NotFoundException("Domain not found");
    if (record.status === "ACTIVE") {
      return { ...record, message: "Domain is already active" };
    }
    return this.prisma.tenantDomain.update({
      where: { id: record.id },
      data: { status: "ACTIVE" },
    });
  }

  async removeDomain(tenantId: string, domainId: string) {
    const record = await this.prisma.tenantDomain.findFirst({
      where: { id: domainId, tenantId },
    });
    if (!record) throw new NotFoundException("Domain not found");
    await this.prisma.tenantDomain.delete({ where: { id: record.id } });
    return { ok: true };
  }

  encryptField(plain: string): string {
    const iv = randomBytes(16);
    const cipher = createCipheriv("aes-256-cbc", ENC_KEY, iv);
    const encrypted = Buffer.concat([
      cipher.update(plain, "utf8"),
      cipher.final(),
    ]);
    return `${iv.toString("hex")}:${encrypted.toString("hex")}`;
  }

  decryptField(payload: string): string {
    const [ivHex, dataHex] = payload.split(":");
    const decipher = createDecipheriv(
      "aes-256-cbc",
      ENC_KEY,
      Buffer.from(ivHex, "hex"),
    );
    return Buffer.concat([
      decipher.update(Buffer.from(dataHex, "hex")),
      decipher.final(),
    ]).toString("utf8");
  }
}
