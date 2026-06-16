import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";

const DEFAULT_STAGES = [
  { name: "Prospecting", sortOrder: 0, probability: 10 },
  { name: "Qualification", sortOrder: 1, probability: 25 },
  { name: "Proposal", sortOrder: 2, probability: 50 },
  { name: "Negotiation", sortOrder: 3, probability: 75 },
  { name: "Won", sortOrder: 4, probability: 100, isWon: true },
  { name: "Lost", sortOrder: 5, probability: 0, isLost: true },
];

@Injectable()
export class CrmService {
  constructor(private readonly prisma: PrismaService) {}

  async ensurePipelineStages(tenantId: string) {
    const count = await this.prisma.pipelineStage.count({
      where: { tenantId },
    });
    if (count > 0) return;
    await this.prisma.pipelineStage.createMany({
      data: DEFAULT_STAGES.map((s) => ({ tenantId, ...s })),
    });
  }

  async listLeads(tenantId: string) {
    return this.prisma.lead.findMany({
      where: { tenantId },
      include: {
        assignedTo: { select: { id: true, firstName: true, lastName: true } },
      },
      orderBy: { createdAt: "desc" },
    });
  }

  async createLead(tenantId: string, data: Record<string, unknown>) {
    const lead = await this.prisma.lead.create({
      data: { tenantId, ...(data as object) } as never,
    });
    await this.applyScoring(tenantId, lead.id);
    await this.applyAssignment(tenantId, lead.id);
    return this.prisma.lead.findUnique({
      where: { id: lead.id },
      include: {
        assignedTo: { select: { id: true, firstName: true, lastName: true } },
      },
    });
  }

  async updateLead(
    tenantId: string,
    id: string,
    data: Record<string, unknown>,
  ) {
    await this.assertLead(tenantId, id);
    await this.prisma.lead.update({
      where: { id },
      data: data as never,
    });
    await this.applyScoring(tenantId, id);
    return this.prisma.lead.findUnique({
      where: { id },
      include: {
        assignedTo: { select: { id: true, firstName: true, lastName: true } },
      },
    });
  }

  async convertLead(tenantId: string, id: string) {
    const lead = await this.assertLead(tenantId, id);
    const customer = await this.prisma.customer.create({
      data: {
        tenantId,
        name: `${lead.firstName} ${lead.lastName}`.trim(),
        email: lead.email,
        phone: lead.phone,
      },
    });
    return this.prisma.lead.update({
      where: { id },
      data: {
        status: "CONVERTED",
        customerId: customer.id,
        convertedAt: new Date(),
      },
      include: { customer: true },
    });
  }

  async listEnquiries(tenantId: string) {
    return this.prisma.enquiry.findMany({
      where: { tenantId },
      include: { lead: true },
      orderBy: { createdAt: "desc" },
    });
  }

  async createEnquiry(tenantId: string, data: Record<string, unknown>) {
    return this.prisma.enquiry.create({
      data: { tenantId, ...(data as object) } as never,
    });
  }

  async listStages(tenantId: string) {
    await this.ensurePipelineStages(tenantId);
    return this.prisma.pipelineStage.findMany({
      where: { tenantId },
      orderBy: { sortOrder: "asc" },
    });
  }

  async listOpportunities(tenantId: string) {
    await this.ensurePipelineStages(tenantId);
    return this.prisma.opportunity.findMany({
      where: { tenantId },
      include: {
        stage: true,
        lead: true,
        customer: true,
        assignedTo: { select: { id: true, firstName: true, lastName: true } },
      },
      orderBy: { updatedAt: "desc" },
    });
  }

  async createOpportunity(tenantId: string, data: Record<string, unknown>) {
    await this.ensurePipelineStages(tenantId);
    return this.prisma.opportunity.create({
      data: { tenantId, ...(data as object) } as never,
      include: { stage: true },
    });
  }

  async moveOpportunity(tenantId: string, id: string, stageId: string) {
    await this.assertOpportunity(tenantId, id);
    return this.prisma.opportunity.update({
      where: { id },
      data: { stageId },
      include: { stage: true },
    });
  }

  async pipelineBoard(tenantId: string) {
    await this.ensurePipelineStages(tenantId);
    const stages = await this.prisma.pipelineStage.findMany({
      where: { tenantId },
      orderBy: { sortOrder: "asc" },
      include: {
        opportunities: {
          include: {
            assignedTo: {
              select: { id: true, firstName: true, lastName: true },
            },
            customer: true,
          },
        },
      },
    });
    return stages;
  }

  async pipelineAnalytics(tenantId: string) {
    const opps = await this.prisma.opportunity.findMany({
      where: { tenantId },
      include: { stage: true },
    });
    const totalValue = opps.reduce((s, o) => s + Number(o.amount), 0);
    const won = opps.filter((o) => o.stage.isWon);
    const lost = opps.filter((o) => o.stage.isLost);
    const open = opps.filter((o) => !o.stage.isWon && !o.stage.isLost);
    return {
      totalOpportunities: opps.length,
      totalPipelineValue: totalValue,
      wonCount: won.length,
      wonValue: won.reduce((s, o) => s + Number(o.amount), 0),
      lostCount: lost.length,
      openCount: open.length,
      openValue: open.reduce((s, o) => s + Number(o.amount), 0),
      winRate: opps.length ? (won.length / opps.length) * 100 : 0,
    };
  }

  async listActivities(
    tenantId: string,
    filters?: { leadId?: string; opportunityId?: string },
  ) {
    return this.prisma.crmActivity.findMany({
      where: { tenantId, ...filters },
      include: {
        assignedTo: { select: { id: true, firstName: true, lastName: true } },
        createdBy: { select: { id: true, firstName: true, lastName: true } },
      },
      orderBy: { createdAt: "desc" },
    });
  }

  async createActivity(
    tenantId: string,
    userId: string,
    data: Record<string, unknown>,
  ) {
    return this.prisma.crmActivity.create({
      data: { tenantId, createdById: userId, ...(data as object) } as never,
    });
  }

  async completeActivity(tenantId: string, id: string) {
    await this.assertActivity(tenantId, id);
    return this.prisma.crmActivity.update({
      where: { id },
      data: { status: "COMPLETED", completedAt: new Date() },
    });
  }

  async listScoringRules(tenantId: string) {
    return this.prisma.leadScoringRule.findMany({
      where: { tenantId, isActive: true },
    });
  }

  async createScoringRule(tenantId: string, data: Record<string, unknown>) {
    return this.prisma.leadScoringRule.create({
      data: { tenantId, ...(data as object) } as never,
    });
  }

  async listAssignmentRules(tenantId: string) {
    return this.prisma.assignmentRule.findMany({
      where: { tenantId, isActive: true },
    });
  }

  async createAssignmentRule(tenantId: string, data: Record<string, unknown>) {
    return this.prisma.assignmentRule.create({
      data: { tenantId, ...(data as object) } as never,
    });
  }

  async logCommunication(tenantId: string, data: Record<string, unknown>) {
    return this.prisma.communicationLog.create({
      data: { tenantId, ...(data as object) } as never,
    });
  }

  async listCommunications(tenantId: string) {
    return this.prisma.communicationLog.findMany({
      where: { tenantId },
      orderBy: { createdAt: "desc" },
      take: 100,
    });
  }

  async sendWhatsApp(
    tenantId: string,
    data: { leadId?: string; customerId?: string; body: string },
  ) {
    return this.logCommunication(tenantId, {
      channel: "WHATSAPP",
      direction: "OUTBOUND",
      leadId: data.leadId,
      customerId: data.customerId,
      body: data.body,
      status: "SENT",
      externalId: `wa_${Date.now()}`,
    });
  }

  async crmDashboard(tenantId: string) {
    const [leads, opps, activities, analytics] = await Promise.all([
      this.prisma.lead.count({ where: { tenantId } }),
      this.prisma.opportunity.count({ where: { tenantId } }),
      this.prisma.crmActivity.count({ where: { tenantId, status: "PENDING" } }),
      this.pipelineAnalytics(tenantId),
    ]);
    return {
      totalLeads: leads,
      opportunityCount: opps,
      pendingActivities: activities,
      ...analytics,
    };
  }

  private async applyScoring(tenantId: string, leadId: string) {
    const [lead, rules] = await Promise.all([
      this.prisma.lead.findFirst({ where: { id: leadId, tenantId } }),
      this.prisma.leadScoringRule.findMany({
        where: { tenantId, isActive: true },
      }),
    ]);
    if (!lead) return;
    let score = 0;
    for (const rule of rules) {
      const val = String((lead as Record<string, unknown>)[rule.field] ?? "");
      if (rule.operator === "eq" && val === rule.value) score += rule.points;
      if (rule.operator === "contains" && val.includes(rule.value))
        score += rule.points;
      if (rule.operator === "exists" && val) score += rule.points;
    }
    await this.prisma.lead.update({ where: { id: leadId }, data: { score } });
  }

  private async applyAssignment(tenantId: string, leadId: string) {
    const lead = await this.prisma.lead.findFirst({
      where: { id: leadId, tenantId },
    });
    if (!lead || lead.assignedToId) return;
    const rules = await this.prisma.assignmentRule.findMany({
      where: { tenantId, isActive: true },
      orderBy: { priority: "desc" },
    });
    for (const rule of rules) {
      const criteria = rule.criteria as Record<string, string>;
      if (criteria.source && lead.source !== criteria.source) continue;
      await this.prisma.lead.update({
        where: { id: leadId },
        data: { assignedToId: rule.assignToUserId },
      });
      return;
    }
  }

  private async assertLead(tenantId: string, id: string) {
    const lead = await this.prisma.lead.findFirst({ where: { id, tenantId } });
    if (!lead) throw new NotFoundException("Lead not found");
    return lead;
  }

  private async assertOpportunity(tenantId: string, id: string) {
    const opp = await this.prisma.opportunity.findFirst({
      where: { id, tenantId },
    });
    if (!opp) throw new NotFoundException("Opportunity not found");
    return opp;
  }

  private async assertActivity(tenantId: string, id: string) {
    const act = await this.prisma.crmActivity.findFirst({
      where: { id, tenantId },
    });
    if (!act) throw new NotFoundException("Activity not found");
    return act;
  }
}
