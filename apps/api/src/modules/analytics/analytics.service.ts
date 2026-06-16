import { Injectable, NotFoundException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../../prisma/prisma.service";

@Injectable()
export class AnalyticsService {
  constructor(private readonly prisma: PrismaService) {}

  async kpis(tenantId: string) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const [leads, orders, revenue, employees] = await Promise.all([
      this.prisma.lead.count({ where: { tenantId } }),
      this.prisma.salesOrder.count({
        where: { tenantId, createdAt: { gte: today } },
      }),
      this.prisma.salesPayment.aggregate({
        where: { tenantId, createdAt: { gte: today } },
        _sum: { amount: true },
      }),
      this.prisma.employee.count({ where: { tenantId, isActive: true } }),
    ]);
    return {
      totalLeads: leads,
      ordersToday: orders,
      revenueToday: Number(revenue._sum.amount ?? 0),
      activeEmployees: employees,
    };
  }

  async listDashboards(tenantId: string) {
    return this.prisma.analyticsDashboard.findMany({
      where: { tenantId },
      orderBy: { createdAt: "desc" },
    });
  }

  async createDashboard(
    tenantId: string,
    data: { name: string; layout?: unknown[]; widgets?: unknown[] },
  ) {
    if (data.layout) {
      await this.prisma.analyticsDashboard.updateMany({
        where: { tenantId, isDefault: true },
        data: { isDefault: false },
      });
    }
    return this.prisma.analyticsDashboard.create({
      data: {
        tenantId,
        name: data.name,
        layout: (data.layout ?? []) as Prisma.InputJsonValue,
        widgets: (data.widgets ?? []) as Prisma.InputJsonValue,
        isDefault: true,
      },
    });
  }

  async listReports(tenantId: string) {
    return this.prisma.reportDefinition.findMany({
      where: { tenantId },
      include: {
        schedules: true,
        runs: { take: 5, orderBy: { startedAt: "desc" } },
      },
    });
  }

  async createReport(
    tenantId: string,
    data: {
      name: string;
      reportType: string;
      config?: object;
      format?: "PDF" | "EXCEL" | "CSV" | "JSON";
    },
  ) {
    return this.prisma.reportDefinition.create({
      data: {
        tenantId,
        name: data.name,
        reportType: data.reportType,
        config: data.config ?? {},
        format: data.format ?? "JSON",
      },
    });
  }

  async runReport(tenantId: string, reportId: string) {
    const report = await this.prisma.reportDefinition.findFirst({
      where: { id: reportId, tenantId },
    });
    if (!report) throw new NotFoundException("Report not found");

    const output = await this.generateReportData(tenantId, report.reportType);
    const run = await this.prisma.reportRun.create({
      data: {
        tenantId,
        reportId: report.id,
        status: "COMPLETED",
        format: report.format,
        outputData: output,
        completedAt: new Date(),
      },
    });

    return {
      run,
      export:
        report.format === "CSV"
          ? this.toCsv(output)
          : report.format === "EXCEL"
            ? {
                type: "excel",
                sheets: [{ name: report.name, rows: output.rows }],
              }
            : report.format === "PDF"
              ? { type: "pdf", title: report.name, content: output }
              : output,
    };
  }

  async scheduleReport(
    tenantId: string,
    reportId: string,
    data: { cron: string; recipients: string[] },
  ) {
    const report = await this.prisma.reportDefinition.findFirst({
      where: { id: reportId, tenantId },
    });
    if (!report) throw new NotFoundException("Report not found");
    const nextRunAt = new Date();
    nextRunAt.setDate(nextRunAt.getDate() + 1);
    return this.prisma.scheduledReport.create({
      data: {
        tenantId,
        reportId,
        cron: data.cron,
        recipients: data.recipients,
        nextRunAt,
      },
    });
  }

  private async generateReportData(tenantId: string, reportType: string) {
    if (reportType === "sales") {
      const orders = await this.prisma.salesOrder.findMany({
        where: { tenantId },
        take: 100,
        include: { customer: true },
      });
      return {
        rows: orders.map((o) => ({
          id: o.id,
          customer: o.customer?.name,
          total: Number(o.total),
        })),
      };
    }
    const leads = await this.prisma.lead.findMany({
      where: { tenantId },
      take: 100,
    });
    return {
      rows: leads.map((l) => ({
        name: `${l.firstName} ${l.lastName}`,
        status: l.status,
        score: l.score,
      })),
    };
  }

  private toCsv(output: { rows: Record<string, unknown>[] }) {
    const rows = output.rows;
    if (!rows.length) return "no_data";
    const headers = Object.keys(rows[0]);
    const lines = [
      headers.join(","),
      ...rows.map((r) => headers.map((h) => String(r[h] ?? "")).join(",")),
    ];
    return lines.join("\n");
  }
}
