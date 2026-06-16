import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { randomInt } from "crypto";

@Injectable()
export class ServiceService {
  constructor(private readonly prisma: PrismaService) {}

  async dashboard(tenantId: string) {
    const [tickets, open, completed, amcs] = await Promise.all([
      this.prisma.serviceTicket.count({ where: { tenantId } }),
      this.prisma.serviceTicket.count({
        where: {
          tenantId,
          status: { in: ["NEW", "ASSIGNED", "IN_PROGRESS", "ON_HOLD"] },
        },
      }),
      this.prisma.serviceTicket.count({
        where: { tenantId, status: "COMPLETED" },
      }),
      this.prisma.amcContract.count({
        where: { tenantId, status: "ACTIVE" },
      }),
    ]);
    return { tickets, open, completed, activeAmcs: amcs };
  }

  async kanban(tenantId: string) {
    const tickets = await this.prisma.serviceTicket.findMany({
      where: { tenantId },
      include: { customer: true, assignedTechnician: true, jobCards: true },
      orderBy: { createdAt: "desc" },
    });
    const columns = [
      "NEW",
      "ASSIGNED",
      "IN_PROGRESS",
      "ON_HOLD",
      "COMPLETED",
    ] as const;
    return columns.map((status) => ({
      status,
      tickets: tickets.filter((t) => t.status === status),
    }));
  }

  async listTickets(tenantId: string) {
    return this.prisma.serviceTicket.findMany({
      where: { tenantId },
      include: { customer: true, assignedTechnician: true, jobCards: true },
      orderBy: { createdAt: "desc" },
    });
  }

  async createTicket(tenantId: string, data: Record<string, unknown>) {
    const count = await this.prisma.serviceTicket.count({
      where: { tenantId },
    });
    const ticketNumber = `SRV-${String(count + 1).padStart(5, "0")}`;
    let dueAt: Date | undefined;
    if (data.slaRuleId) {
      const sla = await this.prisma.slaRule.findFirst({
        where: { id: data.slaRuleId as string, tenantId },
      });
      if (sla) {
        dueAt = new Date();
        dueAt.setHours(dueAt.getHours() + sla.resolutionHours);
      }
    }
    return this.prisma.serviceTicket.create({
      data: {
        tenantId,
        ticketNumber,
        title: data.title as string,
        description: (data.description as string) ?? null,
        customerId: (data.customerId as string) ?? null,
        priority: (data.priority as never) ?? "MEDIUM",
        slaRuleId: (data.slaRuleId as string) ?? null,
        amcContractId: (data.amcContractId as string) ?? null,
        dueAt,
      },
      include: { customer: true },
    });
  }

  async assignTechnician(
    tenantId: string,
    ticketId: string,
    technicianId: string,
  ) {
    const ticket = await this.assertTicket(tenantId, ticketId);
    const updated = await this.prisma.serviceTicket.update({
      where: { id: ticket.id },
      data: { assignedTechnicianId: technicianId, status: "ASSIGNED" },
    });
    await this.prisma.serviceJobCard.create({
      data: {
        tenantId,
        ticketId: ticket.id,
        technicianId,
        status: "ASSIGNED",
      },
    });
    return updated;
  }

  async createJobCard(
    tenantId: string,
    ticketId: string,
    data: { technicianId?: string; notes?: string },
  ) {
    await this.assertTicket(tenantId, ticketId);
    return this.prisma.serviceJobCard.create({
      data: {
        tenantId,
        ticketId,
        technicianId: data.technicianId,
        notes: data.notes,
        status: "IN_PROGRESS",
        startedAt: new Date(),
      },
    });
  }

  async startJobCard(tenantId: string, jobCardId: string) {
    const card = await this.prisma.serviceJobCard.findFirst({
      where: { id: jobCardId, tenantId },
    });
    if (!card) throw new NotFoundException("Job card not found");
    return this.prisma.serviceJobCard.update({
      where: { id: card.id },
      data: { status: "IN_PROGRESS", startedAt: new Date() },
    });
  }

  async requestCompletionOtp(tenantId: string, ticketId: string) {
    const ticket = await this.assertTicket(tenantId, ticketId);
    const otp = String(randomInt(100000, 999999));
    await this.prisma.serviceTicket.update({
      where: { id: ticket.id },
      data: { completionOtp: otp },
    });
    return { otp };
  }

  async completeTicket(
    tenantId: string,
    ticketId: string,
    data: { otp: string; signature?: string },
  ) {
    const ticket = await this.assertTicket(tenantId, ticketId);
    if (!ticket.completionOtp || ticket.completionOtp !== data.otp) {
      throw new BadRequestException("Invalid completion OTP");
    }
    return this.prisma.serviceTicket.update({
      where: { id: ticket.id },
      data: {
        status: "COMPLETED",
        completedAt: new Date(),
        customerSignature: data.signature ?? null,
        completionOtp: null,
      },
    });
  }

  async listSlaRules(tenantId: string) {
    return this.prisma.slaRule.findMany({
      where: { tenantId, isActive: true },
    });
  }

  async createSlaRule(tenantId: string, data: Record<string, unknown>) {
    return this.prisma.slaRule.create({
      data: { tenantId, ...(data as object) } as never,
    });
  }

  async listAmcContracts(tenantId: string) {
    return this.prisma.amcContract.findMany({
      where: { tenantId },
      include: { customer: true },
      orderBy: { createdAt: "desc" },
    });
  }

  async createAmcContract(tenantId: string, data: Record<string, unknown>) {
    const count = await this.prisma.amcContract.count({ where: { tenantId } });
    return this.prisma.amcContract.create({
      data: {
        tenantId,
        contractNumber: `AMC-${String(count + 1).padStart(4, "0")}`,
        customerId: data.customerId as string,
        startDate: new Date(data.startDate as string),
        endDate: new Date(data.endDate as string),
        amount: data.amount ?? 0,
      } as never,
      include: { customer: true },
    });
  }

  private async assertTicket(tenantId: string, id: string) {
    const ticket = await this.prisma.serviceTicket.findFirst({
      where: { id, tenantId },
    });
    if (!ticket) throw new NotFoundException("Service ticket not found");
    return ticket;
  }
}
