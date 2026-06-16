import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  Query,
  UseGuards,
} from "@nestjs/common";
import { ApiTags, ApiBearerAuth } from "@nestjs/swagger";
import { JwtAuthGuard } from "../../common/guards/auth.guard";
import { RbacGuard } from "../../common/guards/rbac.guard";
import { ModuleEntitlementGuard } from "../../common/guards/module-entitlement.guard";
import { Permissions } from "../../common/decorators/permissions.decorator";
import { RequireModule } from "../../common/decorators/module.decorator";
import {
  TenantId,
  CurrentUser,
} from "../../common/decorators/current-user.decorator";
import { HrmsService } from "./hrms.service";

@ApiTags("HRMS")
@Controller({ path: "hrms", version: "1" })
@UseGuards(JwtAuthGuard, ModuleEntitlementGuard, RbacGuard)
@RequireModule("HRMS")
@ApiBearerAuth()
export class HrmsController {
  constructor(private readonly hrms: HrmsService) {}

  @Get("dashboard")
  @Permissions("hrms:read:employees")
  dashboard(@TenantId() tenantId: string) {
    return this.hrms.hrmsDashboard(tenantId!);
  }

  @Get("employees")
  @Permissions("hrms:read:employees")
  listEmployees(@TenantId() tenantId: string) {
    return this.hrms.listEmployees(tenantId!);
  }

  @Post("employees")
  @Permissions("hrms:write:employees")
  createEmployee(
    @TenantId() tenantId: string,
    @Body() body: Record<string, unknown>,
  ) {
    return this.hrms.createEmployee(tenantId!, body);
  }

  @Get("shifts")
  @Permissions("hrms:read:employees")
  listShifts(@TenantId() tenantId: string) {
    return this.hrms.listShifts(tenantId!);
  }

  @Post("shifts")
  @Permissions("hrms:write:employees")
  createShift(
    @TenantId() tenantId: string,
    @Body() body: Record<string, unknown>,
  ) {
    return this.hrms.createShift(tenantId!, body);
  }

  @Post("attendance/check-in")
  @Permissions("hrms:write:attendance")
  checkIn(
    @TenantId() tenantId: string,
    @Body() body: { employeeId: string; latitude?: number; longitude?: number },
  ) {
    return this.hrms.checkIn(tenantId!, body.employeeId, body);
  }

  @Post("attendance/check-out")
  @Permissions("hrms:write:attendance")
  checkOut(@TenantId() tenantId: string, @Body() body: { employeeId: string }) {
    return this.hrms.checkOut(tenantId!, body.employeeId);
  }

  @Get("attendance")
  @Permissions("hrms:read:attendance")
  listAttendance(@TenantId() tenantId: string, @Query("month") month?: string) {
    return this.hrms.listAttendance(tenantId!, month);
  }

  @Get("leave-types")
  @Permissions("hrms:read:leave")
  leaveTypes(@TenantId() tenantId: string) {
    return this.hrms.listLeaveTypes(tenantId!);
  }

  @Get("leave-requests")
  @Permissions("hrms:read:leave")
  listLeaves(@TenantId() tenantId: string) {
    return this.hrms.listLeaveRequests(tenantId!);
  }

  @Post("leave-requests")
  @Permissions("hrms:write:leave")
  requestLeave(
    @TenantId() tenantId: string,
    @Body() body: Record<string, unknown>,
  ) {
    return this.hrms.requestLeave(tenantId!, body);
  }

  @Patch("leave-requests/:id/approve")
  @Permissions("hrms:approve:leave")
  approveLeave(
    @TenantId() tenantId: string,
    @Param("id") id: string,
    @CurrentUser() user: { userId: string },
  ) {
    return this.hrms.approveLeave(tenantId!, id, user.userId);
  }

  @Get("salary-structures")
  @Permissions("hrms:read:employees")
  salaryStructures(@TenantId() tenantId: string) {
    return this.hrms.listSalaryStructures(tenantId!);
  }

  @Post("salary-structures")
  @Permissions("hrms:write:employees")
  createSalaryStructure(
    @TenantId() tenantId: string,
    @Body() body: Record<string, unknown>,
  ) {
    return this.hrms.createSalaryStructure(tenantId!, body);
  }

  @Post("employees/:id/salary")
  @Permissions("hrms:write:employees")
  assignSalary(
    @Param("id") employeeId: string,
    @Body() body: { salaryStructureId: string },
  ) {
    return this.hrms.assignSalary(employeeId, body.salaryStructureId);
  }

  @Get("payroll")
  @Permissions("hrms:read:employees")
  listPayroll(@TenantId() tenantId: string) {
    return this.hrms.listPayrollRuns(tenantId!);
  }

  @Post("payroll/process")
  @Permissions("hrms:write:employees")
  processPayroll(
    @TenantId() tenantId: string,
    @Body() body: Record<string, unknown>,
  ) {
    return this.hrms.processPayroll(tenantId!, body as never);
  }

  @Get("performance")
  @Permissions("hrms:read:employees")
  listPerformance(@TenantId() tenantId: string) {
    return this.hrms.listPerformanceReviews(tenantId!);
  }

  @Post("performance")
  @Permissions("hrms:write:employees")
  createPerformance(
    @TenantId() tenantId: string,
    @Body() body: Record<string, unknown>,
  ) {
    return this.hrms.createPerformanceReview(tenantId!, body);
  }

  @Get("recruitment/jobs")
  @Permissions("hrms:read:employees")
  listJobs(@TenantId() tenantId: string) {
    return this.hrms.listJobOpenings(tenantId!);
  }

  @Post("recruitment/jobs")
  @Permissions("hrms:write:employees")
  createJob(
    @TenantId() tenantId: string,
    @Body() body: Record<string, unknown>,
  ) {
    return this.hrms.createJobOpening(tenantId!, body);
  }

  @Post("recruitment/jobs/:id/apply")
  apply(
    @Param("id") jobOpeningId: string,
    @Body() body: Record<string, unknown>,
  ) {
    return this.hrms.applyForJob(jobOpeningId, body);
  }
}
