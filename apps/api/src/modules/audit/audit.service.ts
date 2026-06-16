import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";

export interface AuditEntry {
  actorId?: string;
  actorType: "PLATFORM" | "TENANT";
  tenantId?: string;
  action: string;
  resource: string;
  resourceId?: string;
  after?: object;
  ipAddress?: string;
}

@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  async log(entry: AuditEntry): Promise<void> {
    await this.prisma.auditLog.create({
      data: {
        actorId: entry.actorId,
        actorType: entry.actorType,
        tenantId: entry.tenantId,
        action: entry.action,
        resource: entry.resource,
        resourceId: entry.resourceId,
        after: entry.after as never,
        ipAddress: entry.ipAddress,
      },
    });
  }
}
