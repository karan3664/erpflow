import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";

@Injectable()
export class HrmsService {
  constructor(private readonly prisma: PrismaService) {}

  async ensureLeaveTypes(tenantId: string) {
    const count = await this.prisma.leaveType.count({ where: { tenantId } });
    if (count > 0) return;
    await this.prisma.leaveType.createMany({
      data: [
        { tenantId, name: "Casual Leave", daysAllowed: 12, isPaid: true },
        { tenantId, name: "Sick Leave", daysAllowed: 10, isPaid: true },
        { tenantId, name: "Earned Leave", daysAllowed: 15, isPaid: true },
      ],
    });
  }

  async listEmployees(tenantId: string) {
    return this.prisma.employee.findMany({
      where: { tenantId },
      include: { salaryAssignments: { include: { salaryStructure: true } } },
      orderBy: { createdAt: "desc" },
    });
  }

  async createEmployee(tenantId: string, data: Record<string, unknown>) {
    return this.prisma.employee.create({
      data: {
        tenantId,
        ...(data as object),
        joinDate: new Date((data.joinDate as string) ?? Date.now()),
      } as never,
    });
  }

  async listShifts(tenantId: string) {
    return this.prisma.shift.findMany({ where: { tenantId, isActive: true } });
  }

  async createShift(tenantId: string, data: Record<string, unknown>) {
    return this.prisma.shift.create({
      data: { tenantId, ...(data as object) } as never,
    });
  }

  async checkIn(
    tenantId: string,
    employeeId: string,
    data: { latitude?: number; longitude?: number },
  ) {
    await this.assertEmployee(tenantId, employeeId);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return this.prisma.attendanceRecord.upsert({
      where: { employeeId_date: { employeeId, date: today } },
      create: {
        tenantId,
        employeeId,
        date: today,
        checkIn: new Date(),
        status: "PRESENT",
        latitude: data.latitude,
        longitude: data.longitude,
      },
      update: {
        checkIn: new Date(),
        latitude: data.latitude,
        longitude: data.longitude,
      },
    });
  }

  async checkOut(tenantId: string, employeeId: string) {
    await this.assertEmployee(tenantId, employeeId);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const record = await this.prisma.attendanceRecord.findUnique({
      where: { employeeId_date: { employeeId, date: today } },
    });
    if (!record) throw new BadRequestException("No check-in found for today");
    return this.prisma.attendanceRecord.update({
      where: { id: record.id },
      data: { checkOut: new Date() },
    });
  }

  async listAttendance(tenantId: string, month?: string) {
    const start = month
      ? new Date(`${month}-01`)
      : new Date(new Date().getFullYear(), new Date().getMonth(), 1);
    const end = new Date(start.getFullYear(), start.getMonth() + 1, 0);
    return this.prisma.attendanceRecord.findMany({
      where: { tenantId, date: { gte: start, lte: end } },
      include: { employee: true },
      orderBy: { date: "desc" },
    });
  }

  async listLeaveTypes(tenantId: string) {
    await this.ensureLeaveTypes(tenantId);
    return this.prisma.leaveType.findMany({ where: { tenantId } });
  }

  async requestLeave(tenantId: string, data: Record<string, unknown>) {
    await this.ensureLeaveTypes(tenantId);
    return this.prisma.leaveRequest.create({
      data: {
        tenantId,
        ...(data as object),
        startDate: new Date(data.startDate as string),
        endDate: new Date(data.endDate as string),
      } as never,
      include: { leaveType: true, employee: true },
    });
  }

  async approveLeave(tenantId: string, id: string, approverId: string) {
    const req = await this.prisma.leaveRequest.findFirst({
      where: { id, tenantId },
    });
    if (!req) throw new NotFoundException("Leave request not found");
    return this.prisma.leaveRequest.update({
      where: { id },
      data: { status: "APPROVED", approvedBy: approverId },
      include: { employee: true, leaveType: true },
    });
  }

  async listLeaveRequests(tenantId: string) {
    return this.prisma.leaveRequest.findMany({
      where: { tenantId },
      include: { employee: true, leaveType: true },
      orderBy: { createdAt: "desc" },
    });
  }

  async listSalaryStructures(tenantId: string) {
    return this.prisma.salaryStructure.findMany({
      where: { tenantId, isActive: true },
    });
  }

  async createSalaryStructure(tenantId: string, data: Record<string, unknown>) {
    return this.prisma.salaryStructure.create({
      data: { tenantId, ...(data as object) } as never,
    });
  }

  async assignSalary(employeeId: string, salaryStructureId: string) {
    return this.prisma.employeeSalary.create({
      data: { employeeId, salaryStructureId },
      include: { salaryStructure: true },
    });
  }

  async processPayroll(
    tenantId: string,
    data: { periodStart: string; periodEnd: string },
  ) {
    const employees = await this.prisma.employee.findMany({
      where: { tenantId, isActive: true },
      include: { salaryAssignments: { include: { salaryStructure: true } } },
    });
    const run = await this.prisma.payrollRun.create({
      data: {
        tenantId,
        periodStart: new Date(data.periodStart),
        periodEnd: new Date(data.periodEnd),
        status: "PROCESSED",
        processedAt: new Date(),
      },
    });
    let totalAmount = 0;
    for (const emp of employees) {
      const structure = emp.salaryAssignments[0]?.salaryStructure;
      if (!structure) continue;
      const gross = Number(structure.baseSalary);
      const tds = gross * 0.1;
      const net = gross - tds;
      totalAmount += net;
      await this.prisma.payslip.create({
        data: {
          payrollRunId: run.id,
          employeeId: emp.id,
          grossPay: gross,
          deductions: tds,
          netPay: net,
          breakdown: { base: gross, tds, net },
        },
      });
    }
    return this.prisma.payrollRun.update({
      where: { id: run.id },
      data: { totalAmount },
      include: { payslips: { include: { employee: true } } },
    });
  }

  async listPayrollRuns(tenantId: string) {
    return this.prisma.payrollRun.findMany({
      where: { tenantId },
      include: { payslips: { include: { employee: true } } },
      orderBy: { createdAt: "desc" },
    });
  }

  async createPerformanceReview(
    tenantId: string,
    data: Record<string, unknown>,
  ) {
    return this.prisma.performanceReview.create({
      data: { tenantId, ...(data as object) } as never,
    });
  }

  async listPerformanceReviews(tenantId: string) {
    return this.prisma.performanceReview.findMany({
      where: { tenantId },
      include: { employee: true },
      orderBy: { createdAt: "desc" },
    });
  }

  async listJobOpenings(tenantId: string) {
    return this.prisma.jobOpening.findMany({
      where: { tenantId },
      include: { applications: true },
      orderBy: { createdAt: "desc" },
    });
  }

  async createJobOpening(tenantId: string, data: Record<string, unknown>) {
    return this.prisma.jobOpening.create({
      data: { tenantId, ...(data as object) } as never,
    });
  }

  async applyForJob(jobOpeningId: string, data: Record<string, unknown>) {
    return this.prisma.jobApplication.create({
      data: { jobOpeningId, ...(data as object) } as never,
    });
  }

  async hrmsDashboard(tenantId: string) {
    const [employees, present, pendingLeaves, openJobs] = await Promise.all([
      this.prisma.employee.count({ where: { tenantId, isActive: true } }),
      this.prisma.attendanceRecord.count({
        where: {
          tenantId,
          date: new Date(new Date().setHours(0, 0, 0, 0)),
          status: "PRESENT",
        },
      }),
      this.prisma.leaveRequest.count({
        where: { tenantId, status: "PENDING" },
      }),
      this.prisma.jobOpening.count({ where: { tenantId, isOpen: true } }),
    ]);
    return { employees, presentToday: present, pendingLeaves, openJobs };
  }

  private async assertEmployee(tenantId: string, id: string) {
    const emp = await this.prisma.employee.findFirst({
      where: { id, tenantId },
    });
    if (!emp) throw new NotFoundException("Employee not found");
    return emp;
  }
}
