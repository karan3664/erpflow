import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";

@Injectable()
export class HelpdeskService {
  constructor(private readonly prisma: PrismaService) {}

  async dashboard(tenantId: string) {
    const [open, inProgress, resolved] = await Promise.all([
      this.prisma.helpdeskTicket.count({ where: { tenantId, status: "OPEN" } }),
      this.prisma.helpdeskTicket.count({
        where: { tenantId, status: "IN_PROGRESS" },
      }),
      this.prisma.helpdeskTicket.count({
        where: { tenantId, status: "RESOLVED" },
      }),
    ]);
    return { open, inProgress, resolved };
  }

  async listTickets(tenantId: string) {
    return this.prisma.helpdeskTicket.findMany({
      where: { tenantId },
      include: { assignee: true, replies: true },
      orderBy: { createdAt: "desc" },
    });
  }

  async createTicket(tenantId: string, data: Record<string, unknown>) {
    const count = await this.prisma.helpdeskTicket.count({
      where: { tenantId },
    });
    return this.prisma.helpdeskTicket.create({
      data: {
        tenantId,
        ticketNumber: `HD-${String(count + 1).padStart(5, "0")}`,
        subject: data.subject as string,
        description: (data.description as string) ?? null,
        type: (data.type as never) ?? "EXTERNAL",
        requesterEmail: (data.requesterEmail as string) ?? null,
      },
    });
  }

  async addReply(
    tenantId: string,
    ticketId: string,
    authorId: string,
    data: { body: string; isInternal?: boolean },
  ) {
    const ticket = await this.prisma.helpdeskTicket.findFirst({
      where: { id: ticketId, tenantId },
    });
    if (!ticket) throw new NotFoundException("Ticket not found");
    return this.prisma.helpdeskReply.create({
      data: {
        ticketId,
        authorId,
        body: data.body,
        isInternal: data.isInternal ?? false,
      },
    });
  }

  async resolveTicket(tenantId: string, ticketId: string) {
    const ticket = await this.prisma.helpdeskTicket.findFirst({
      where: { id: ticketId, tenantId },
    });
    if (!ticket) throw new NotFoundException("Ticket not found");
    return this.prisma.helpdeskTicket.update({
      where: { id: ticket.id },
      data: { status: "RESOLVED" },
    });
  }
}
