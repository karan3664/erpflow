import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";

@Injectable()
export class WorkflowService {
  constructor(private readonly prisma: PrismaService) {}

  async listDefinitions(tenantId: string) {
    return this.prisma.workflowDefinition.findMany({
      where: { tenantId, isActive: true },
      include: { steps: { orderBy: { sequence: "asc" } } },
    });
  }

  async createDefinition(
    tenantId: string,
    data: {
      name: string;
      entityType: "PURCHASE_REQUEST" | "LEAVE_REQUEST" | "CUSTOM";
      steps: {
        sequence: number;
        approverUserId?: string;
        condition?: string;
        escalationHours?: number;
      }[];
    },
  ) {
    return this.prisma.workflowDefinition.create({
      data: {
        tenantId,
        name: data.name,
        entityType: data.entityType,
        steps: { create: data.steps },
      },
      include: { steps: { orderBy: { sequence: "asc" } } },
    });
  }

  async startInstance(
    tenantId: string,
    data: {
      definitionId: string;
      entityType: "PURCHASE_REQUEST" | "LEAVE_REQUEST" | "CUSTOM";
      entityId: string;
      requesterId: string;
    },
  ) {
    const def = await this.prisma.workflowDefinition.findFirst({
      where: { id: data.definitionId, tenantId, isActive: true },
      include: { steps: { orderBy: { sequence: "asc" } } },
    });
    if (!def) throw new NotFoundException("Workflow definition not found");
    if (def.steps.length === 0) {
      throw new BadRequestException("Workflow has no steps");
    }

    const firstStep = def.steps[0];
    const approverId = firstStep.approverUserId ?? data.requesterId;

    const instance = await this.prisma.workflowInstance.create({
      data: {
        tenantId,
        definitionId: def.id,
        entityType: data.entityType,
        entityId: data.entityId,
        status: "PENDING",
        currentStep: 1,
        approvals: {
          create: {
            stepId: firstStep.id,
            approverId,
            status: "PENDING",
          },
        },
      },
      include: {
        definition: { include: { steps: true } },
        approvals: { include: { step: true, approver: true } },
      },
    });

    await this.sendNotification(tenantId, approverId, {
      title: "Approval required",
      body: `New ${data.entityType.replace("_", " ").toLowerCase()} awaiting your approval`,
      metadata: { instanceId: instance.id, entityType: data.entityType },
    });

    return instance;
  }

  async inbox(tenantId: string, userId: string) {
    return this.prisma.workflowApproval.findMany({
      where: {
        approverId: userId,
        status: "PENDING",
        instance: { tenantId, status: "PENDING" },
      },
      include: {
        instance: { include: { definition: true } },
        step: true,
      },
      orderBy: { createdAt: "desc" },
    });
  }

  async approve(
    tenantId: string,
    instanceId: string,
    approverId: string,
    comments?: string,
  ) {
    const instance = await this.prisma.workflowInstance.findFirst({
      where: { id: instanceId, tenantId },
      include: {
        definition: { include: { steps: { orderBy: { sequence: "asc" } } } },
        approvals: { include: { step: true } },
      },
    });
    if (!instance) throw new NotFoundException("Workflow instance not found");
    if (instance.status !== "PENDING") {
      throw new BadRequestException("Workflow is not pending");
    }

    const pending = instance.approvals.find(
      (a) => a.status === "PENDING" && a.approverId === approverId,
    );
    if (!pending) {
      throw new BadRequestException("No pending approval for this user");
    }

    await this.prisma.workflowApproval.update({
      where: { id: pending.id },
      data: { status: "APPROVED", comments, actedAt: new Date() },
    });

    const steps = instance.definition.steps;
    const nextSeq = instance.currentStep + 1;
    const nextStep = steps.find((s) => s.sequence === nextSeq);

    if (nextStep) {
      const nextApprover = nextStep.approverUserId ?? approverId;
      const updated = await this.prisma.workflowInstance.update({
        where: { id: instance.id },
        data: {
          currentStep: nextSeq,
          approvals: {
            create: {
              stepId: nextStep.id,
              approverId: nextApprover,
              status: "PENDING",
            },
          },
        },
        include: { approvals: true },
      });
      await this.sendNotification(tenantId, nextApprover, {
        title: "Approval required",
        body: `Step ${nextSeq} approval needed`,
        metadata: { instanceId: instance.id },
      });
      return updated;
    }

    await this.prisma.workflowInstance.update({
      where: { id: instance.id },
      data: { status: "APPROVED", completedAt: new Date() },
    });
    await this.completeEntity(tenantId, instance.entityType, instance.entityId);
    return this.prisma.workflowInstance.findUnique({
      where: { id: instance.id },
      include: { approvals: true },
    });
  }

  async reject(
    tenantId: string,
    instanceId: string,
    approverId: string,
    comments?: string,
  ) {
    const instance = await this.prisma.workflowInstance.findFirst({
      where: { id: instanceId, tenantId },
    });
    if (!instance) throw new NotFoundException("Workflow instance not found");

    const pending = await this.prisma.workflowApproval.findFirst({
      where: {
        instanceId,
        approverId,
        status: "PENDING",
      },
    });
    if (!pending) throw new BadRequestException("No pending approval");

    await this.prisma.workflowApproval.update({
      where: { id: pending.id },
      data: { status: "REJECTED", comments, actedAt: new Date() },
    });

    await this.prisma.workflowInstance.update({
      where: { id: instanceId },
      data: { status: "REJECTED", completedAt: new Date() },
    });

    if (instance.entityType === "PURCHASE_REQUEST") {
      await this.prisma.purchaseRequest.updateMany({
        where: { id: instance.entityId, tenantId },
        data: { status: "REJECTED" },
      });
    } else if (instance.entityType === "LEAVE_REQUEST") {
      await this.prisma.leaveRequest.updateMany({
        where: { id: instance.entityId, tenantId },
        data: { status: "REJECTED" },
      });
    }

    return { status: "REJECTED" };
  }

  async listNotifications(tenantId: string, userId: string) {
    return this.prisma.notification.findMany({
      where: { tenantId, userId },
      orderBy: { sentAt: "desc" },
      take: 50,
    });
  }

  async markNotificationRead(userId: string, notificationId: string) {
    return this.prisma.notification.updateMany({
      where: { id: notificationId, userId },
      data: { isRead: true },
    });
  }

  async getPreferences(userId: string) {
    return this.prisma.notificationPreference.findMany({ where: { userId } });
  }

  async setPreference(
    userId: string,
    data: { channel: string; enabled: boolean; topics?: string[] },
  ) {
    return this.prisma.notificationPreference.upsert({
      where: {
        userId_channel: {
          userId,
          channel: data.channel as never,
        },
      },
      create: {
        userId,
        channel: data.channel as never,
        enabled: data.enabled,
        topics: data.topics ?? [],
      },
      update: {
        enabled: data.enabled,
        topics: data.topics ?? [],
      },
    });
  }

  private async completeEntity(
    tenantId: string,
    entityType: string,
    entityId: string,
  ) {
    if (entityType === "PURCHASE_REQUEST") {
      await this.prisma.purchaseRequest.updateMany({
        where: { id: entityId, tenantId },
        data: { status: "APPROVED" },
      });
    } else if (entityType === "LEAVE_REQUEST") {
      await this.prisma.leaveRequest.updateMany({
        where: { id: entityId, tenantId },
        data: { status: "APPROVED", approvedBy: null },
      });
    }
  }

  private async sendNotification(
    tenantId: string,
    userId: string,
    data: { title: string; body: string; metadata?: Record<string, unknown> },
  ) {
    const pref = await this.prisma.notificationPreference.findUnique({
      where: { userId_channel: { userId, channel: "IN_APP" } },
    });
    if (pref && !pref.enabled) return null;

    return this.prisma.notification.create({
      data: {
        tenantId,
        userId,
        channel: "IN_APP",
        title: data.title,
        body: data.body,
        metadata: (data.metadata ?? {}) as object,
      },
    });
  }
}
