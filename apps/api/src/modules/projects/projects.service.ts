import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";

@Injectable()
export class ProjectsService {
  constructor(private readonly prisma: PrismaService) {}

  async dashboard(tenantId: string) {
    const [projects, tasks, assets, maintenanceDue] = await Promise.all([
      this.prisma.project.count({ where: { tenantId } }),
      this.prisma.projectTask.count({ where: { tenantId } }),
      this.prisma.fixedAsset.count({ where: { tenantId } }),
      this.prisma.assetMaintenance.count({
        where: {
          tenantId,
          completedDate: null,
          scheduledDate: { lte: new Date() },
        },
      }),
    ]);
    return { projects, tasks, assets, maintenanceDue };
  }

  async listProjects(tenantId: string) {
    return this.prisma.project.findMany({
      where: { tenantId },
      include: {
        tasks: true,
        milestones: true,
        members: { include: { user: true } },
        timeEntries: true,
      },
      orderBy: { createdAt: "desc" },
    });
  }

  async createProject(tenantId: string, data: Record<string, unknown>) {
    return this.prisma.project.create({
      data: {
        tenantId,
        code: data.code as string,
        name: data.name as string,
        status: (data.status as never) ?? "PLANNING",
        startDate: data.startDate ? new Date(data.startDate as string) : null,
        endDate: data.endDate ? new Date(data.endDate as string) : null,
        budget: data.budget ?? null,
      } as never,
    });
  }

  async addTask(
    tenantId: string,
    projectId: string,
    data: Record<string, unknown>,
  ) {
    await this.assertProject(tenantId, projectId);
    return this.prisma.projectTask.create({
      data: {
        tenantId,
        projectId,
        title: data.title as string,
        status: (data.status as never) ?? "TODO",
        assigneeId: (data.assigneeId as string) ?? null,
        dueDate: data.dueDate ? new Date(data.dueDate as string) : null,
      },
    });
  }

  async addMilestone(
    tenantId: string,
    projectId: string,
    data: { title: string; targetDate: string },
  ) {
    await this.assertProject(tenantId, projectId);
    return this.prisma.projectMilestone.create({
      data: {
        tenantId,
        projectId,
        title: data.title,
        targetDate: new Date(data.targetDate),
      },
    });
  }

  async addMember(projectId: string, userId: string, role?: string) {
    return this.prisma.projectMember.create({
      data: { projectId, userId, role: role ?? "MEMBER" },
      include: { user: true },
    });
  }

  async logTime(
    tenantId: string,
    userId: string,
    data: {
      projectId: string;
      taskId?: string;
      hours: number;
      entryDate: string;
      description?: string;
    },
  ) {
    await this.assertProject(tenantId, data.projectId);
    return this.prisma.timeEntry.create({
      data: {
        tenantId,
        projectId: data.projectId,
        taskId: data.taskId,
        userId,
        hours: data.hours,
        entryDate: new Date(data.entryDate),
        description: data.description,
      },
      include: { user: true, task: true },
    });
  }

  async listAssets(tenantId: string) {
    return this.prisma.fixedAsset.findMany({
      where: { tenantId },
      include: { maintenance: true, depreciations: true },
      orderBy: { createdAt: "desc" },
    });
  }

  async createAsset(tenantId: string, data: Record<string, unknown>) {
    return this.prisma.fixedAsset.create({
      data: {
        tenantId,
        assetCode: data.assetCode as string,
        name: data.name as string,
        category: (data.category as never) ?? "EQUIPMENT",
        purchaseDate: new Date(data.purchaseDate as string),
        purchaseCost: data.purchaseCost ?? 0,
        salvageValue: data.salvageValue ?? 0,
        usefulLifeMonths: (data.usefulLifeMonths as number) ?? 60,
      } as never,
    });
  }

  async scheduleMaintenance(
    tenantId: string,
    assetId: string,
    data: { scheduledDate: string; description?: string; cost?: number },
  ) {
    await this.assertAsset(tenantId, assetId);
    return this.prisma.assetMaintenance.create({
      data: {
        tenantId,
        assetId,
        scheduledDate: new Date(data.scheduledDate),
        description: data.description,
        cost: data.cost,
      },
    });
  }

  async runDepreciation(tenantId: string, assetId: string) {
    const asset = await this.assertAsset(tenantId, assetId);
    const cost = Number(asset.purchaseCost);
    const salvage = Number(asset.salvageValue);
    const months = asset.usefulLifeMonths;
    const monthly = (cost - salvage) / months;

    const last = await this.prisma.assetDepreciation.findFirst({
      where: { assetId },
      orderBy: { periodDate: "desc" },
    });
    const accumulated = last ? Number(last.accumulatedAmount) : 0;
    const periodDate = new Date();
    periodDate.setDate(1);

    if (accumulated + monthly > cost - salvage) {
      return { message: "Fully depreciated", accumulated };
    }

    return this.prisma.assetDepreciation.create({
      data: {
        tenantId,
        assetId,
        periodDate,
        amount: monthly,
        accumulatedAmount: accumulated + monthly,
      },
    });
  }

  private async assertProject(tenantId: string, id: string) {
    const p = await this.prisma.project.findFirst({ where: { id, tenantId } });
    if (!p) throw new NotFoundException("Project not found");
    return p;
  }

  private async assertAsset(tenantId: string, id: string) {
    const a = await this.prisma.fixedAsset.findFirst({
      where: { id, tenantId },
    });
    if (!a) throw new NotFoundException("Asset not found");
    return a;
  }
}
