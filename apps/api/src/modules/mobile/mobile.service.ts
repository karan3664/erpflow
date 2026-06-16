import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { HrmsService } from "../hrms/hrms.service";
import { InventoryService } from "../inventory/inventory.service";
import { WorkflowService } from "../workflow/workflow.service";

@Injectable()
export class MobileService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly hrms: HrmsService,
    private readonly inventory: InventoryService,
    private readonly workflow: WorkflowService,
  ) {}

  async dashboard(tenantId: string, userId: string) {
    const employee = await this.prisma.employee.findFirst({
      where: { tenantId, userId },
    });
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const attendance = employee
      ? await this.prisma.attendanceRecord.findUnique({
          where: { employeeId_date: { employeeId: employee.id, date: today } },
        })
      : null;

    const [pendingApprovals, unreadNotifications, openTickets, openLeads] =
      await Promise.all([
        this.prisma.workflowApproval.count({
          where: {
            approverId: userId,
            status: "PENDING",
            instance: { tenantId, status: "PENDING" },
          },
        }),
        this.prisma.notification.count({
          where: { tenantId, userId, isRead: false },
        }),
        this.prisma.serviceTicket.count({
          where: {
            tenantId,
            assignedTechnicianId: userId,
            status: { in: ["ASSIGNED", "IN_PROGRESS"] },
          },
        }),
        this.prisma.lead.count({
          where: { tenantId, status: { in: ["NEW", "CONTACTED"] } },
        }),
      ]);

    return {
      attendance: attendance
        ? { checkedIn: !!attendance.checkIn, checkedOut: !!attendance.checkOut }
        : null,
      pendingApprovals,
      unreadNotifications,
      openTickets,
      openLeads,
    };
  }

  async registerDevice(
    tenantId: string,
    userId: string,
    data: {
      platform: "IOS" | "ANDROID" | "WEB";
      pushToken?: string;
      deviceId?: string;
    },
  ) {
    const deviceId = data.deviceId ?? `device-${userId}`;
    return this.prisma.mobileDevice.upsert({
      where: {
        tenantId_userId_deviceId: { tenantId, userId, deviceId },
      },
      create: {
        tenantId,
        userId,
        platform: data.platform,
        pushToken: data.pushToken,
        deviceId,
        lastSeenAt: new Date(),
      },
      update: {
        pushToken: data.pushToken,
        platform: data.platform,
        lastSeenAt: new Date(),
      },
    });
  }

  async resolveEmployee(tenantId: string, userId: string) {
    const employee = await this.prisma.employee.findFirst({
      where: { tenantId, userId },
    });
    if (!employee) {
      throw new NotFoundException(
        "No employee profile linked to this user. Contact HR.",
      );
    }
    return employee;
  }

  async geoCheckIn(
    tenantId: string,
    userId: string,
    data: { latitude: number; longitude: number },
  ) {
    const employee = await this.resolveEmployee(tenantId, userId);
    return this.hrms.checkIn(tenantId, employee.id, data);
  }

  async geoCheckOut(tenantId: string, userId: string) {
    const employee = await this.resolveEmployee(tenantId, userId);
    return this.hrms.checkOut(tenantId, employee.id);
  }

  async listLeaveRequests(tenantId: string, userId: string) {
    const employee = await this.resolveEmployee(tenantId, userId);
    return this.prisma.leaveRequest.findMany({
      where: { tenantId, employeeId: employee.id },
      include: { leaveType: true },
      orderBy: { createdAt: "desc" },
      take: 20,
    });
  }

  async createLeaveRequest(
    tenantId: string,
    userId: string,
    data: {
      leaveTypeId: string;
      startDate: string;
      endDate: string;
      reason?: string;
    },
  ) {
    const employee = await this.resolveEmployee(tenantId, userId);
    await this.hrms.ensureLeaveTypes(tenantId);
    return this.prisma.leaveRequest.create({
      data: {
        tenantId,
        employeeId: employee.id,
        leaveTypeId: data.leaveTypeId,
        startDate: new Date(data.startDate),
        endDate: new Date(data.endDate),
        reason: data.reason,
      },
      include: { leaveType: true },
    });
  }

  async barcodeLookup(tenantId: string, code: string) {
    const product = await this.prisma.product.findFirst({
      where: { tenantId, barcode: code },
      include: { stockItems: true },
    });
    if (product) {
      const qty = product.stockItems.reduce(
        (sum, row) => sum + Number(row.quantity),
        0,
      );
      return {
        product: { name: product.name, sku: product.sku, id: product.id },
        stock: { quantity: qty },
      };
    }
    const variant = await this.prisma.productVariant.findFirst({
      where: { tenantId, barcode: code },
      include: { product: true },
    });
    if (!variant) throw new NotFoundException("Barcode not found");
    return {
      product: {
        name: variant.product.name,
        sku: variant.sku,
        id: variant.product.id,
      },
      stock: { quantity: 0 },
    };
  }

  async crmSummary(tenantId: string) {
    const [leads, customers, opportunities] = await Promise.all([
      this.prisma.lead.findMany({
        where: { tenantId },
        orderBy: { createdAt: "desc" },
        take: 10,
      }),
      this.prisma.customer.findMany({
        where: { tenantId },
        orderBy: { createdAt: "desc" },
        take: 10,
      }),
      this.prisma.opportunity.count({ where: { tenantId } }),
    ]);
    return { leads, customers, openOpportunities: opportunities };
  }

  async salesSummary(tenantId: string) {
    const [orders, payments] = await Promise.all([
      this.prisma.salesOrder.findMany({
        where: { tenantId },
        include: { customer: true },
        orderBy: { createdAt: "desc" },
        take: 10,
      }),
      this.prisma.salesPayment.findMany({
        where: { tenantId },
        orderBy: { createdAt: "desc" },
        take: 10,
      }),
    ]);
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const todayPayments = await this.prisma.salesPayment.aggregate({
      where: { tenantId, createdAt: { gte: todayStart } },
      _sum: { amount: true },
    });
    return {
      orders,
      recentPayments: payments,
      todayCollection: Number(todayPayments._sum.amount ?? 0),
    };
  }

  async serviceTickets(tenantId: string, userId: string) {
    return this.prisma.serviceTicket.findMany({
      where: {
        tenantId,
        OR: [{ assignedTechnicianId: userId }, { assignedTechnicianId: null }],
        status: { not: "COMPLETED" },
      },
      include: { customer: true, jobCards: true },
      orderBy: { createdAt: "desc" },
      take: 20,
    });
  }

  async attachServicePhoto(
    tenantId: string,
    ticketId: string,
    data: { photoBase64: string; caption?: string },
  ) {
    const ticket = await this.prisma.serviceTicket.findFirst({
      where: { id: ticketId, tenantId },
    });
    if (!ticket) throw new NotFoundException("Ticket not found");
    const note = `[Photo] ${data.caption ?? "Field photo attached"}`;
    return this.prisma.serviceTicket.update({
      where: { id: ticket.id },
      data: {
        description: ticket.description
          ? `${ticket.description}\n${note}`
          : note,
      },
    });
  }

  async managerKpis(tenantId: string, userId: string) {
    const inbox = await this.workflow.inbox(tenantId, userId);
    const notifications = await this.workflow.listNotifications(
      tenantId,
      userId,
    );
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const [salesToday, openTickets, activeProjects] = await Promise.all([
      this.prisma.salesOrder.count({
        where: { tenantId, createdAt: { gte: todayStart } },
      }),
      this.prisma.serviceTicket.count({
        where: {
          tenantId,
          status: { in: ["NEW", "ASSIGNED", "IN_PROGRESS"] },
        },
      }),
      this.prisma.project.count({
        where: { tenantId, status: "ACTIVE" },
      }),
    ]);
    return {
      pendingApprovals: inbox.length,
      unreadNotifications: notifications.filter((n) => !n.isRead).length,
      salesOrdersToday: salesToday,
      openServiceTickets: openTickets,
      activeProjects,
    };
  }

  async syncBatch(
    tenantId: string,
    userId: string,
    actions: {
      id: string;
      type: string;
      endpoint: string;
      payload?: Record<string, unknown>;
    }[],
  ) {
    const results: { id: string; success: boolean; error?: string }[] = [];

    for (const action of actions) {
      try {
        await this.dispatchSyncAction(tenantId, userId, action);
        results.push({ id: action.id, success: true });
      } catch (e) {
        results.push({
          id: action.id,
          success: false,
          error: e instanceof Error ? e.message : "Sync failed",
        });
      }
    }

    return {
      synced: results.filter((r) => r.success).length,
      failed: results.filter((r) => !r.success).length,
      results,
    };
  }

  private async dispatchSyncAction(
    tenantId: string,
    userId: string,
    action: {
      type: string;
      endpoint: string;
      payload?: Record<string, unknown>;
    },
  ) {
    const path = action.endpoint.replace(/^\/api\/v1/, "");
    if (path === "/mobile/attendance/check-in") {
      const p = action.payload as { latitude: number; longitude: number };
      await this.geoCheckIn(tenantId, userId, p);
      return;
    }
    if (path === "/mobile/attendance/check-out") {
      await this.geoCheckOut(tenantId, userId);
      return;
    }
    if (path === "/mobile/leave-requests" && action.type === "CREATE") {
      await this.createLeaveRequest(tenantId, userId, action.payload as never);
      return;
    }
    throw new BadRequestException(`Unsupported sync endpoint: ${path}`);
  }
}
