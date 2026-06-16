import { Controller, Get, Post, Body, Param, UseGuards } from "@nestjs/common";
import { ApiTags, ApiBearerAuth } from "@nestjs/swagger";
import { JwtAuthGuard } from "../../common/guards/auth.guard";
import { RbacGuard } from "../../common/guards/rbac.guard";
import { MobileAccessGuard } from "../../common/guards/mobile-access.guard";
import {
  TenantId,
  CurrentUser,
} from "../../common/decorators/current-user.decorator";
import { MobileService } from "./mobile.service";

@ApiTags("Mobile")
@Controller({ path: "mobile", version: "1" })
@UseGuards(JwtAuthGuard, MobileAccessGuard, RbacGuard)
@ApiBearerAuth()
export class MobileController {
  constructor(private readonly mobile: MobileService) {}

  @Get("dashboard")
  dashboard(
    @TenantId() tenantId: string,
    @CurrentUser() user: { userId: string },
  ) {
    return this.mobile.dashboard(tenantId!, user.userId);
  }

  @Post("device-token")
  registerDevice(
    @TenantId() tenantId: string,
    @CurrentUser() user: { userId: string },
    @Body()
    body: {
      platform: "IOS" | "ANDROID" | "WEB";
      pushToken?: string;
      deviceId?: string;
    },
  ) {
    return this.mobile.registerDevice(tenantId!, user.userId, body);
  }

  @Post("attendance/check-in")
  checkIn(
    @TenantId() tenantId: string,
    @CurrentUser() user: { userId: string },
    @Body() body: { latitude: number; longitude: number },
  ) {
    return this.mobile.geoCheckIn(tenantId!, user.userId, body);
  }

  @Post("attendance/check-out")
  checkOut(
    @TenantId() tenantId: string,
    @CurrentUser() user: { userId: string },
  ) {
    return this.mobile.geoCheckOut(tenantId!, user.userId);
  }

  @Get("leave-requests")
  listLeave(
    @TenantId() tenantId: string,
    @CurrentUser() user: { userId: string },
  ) {
    return this.mobile.listLeaveRequests(tenantId!, user.userId);
  }

  @Post("leave-requests")
  createLeave(
    @TenantId() tenantId: string,
    @CurrentUser() user: { userId: string },
    @Body() body: Record<string, unknown>,
  ) {
    return this.mobile.createLeaveRequest(
      tenantId!,
      user.userId,
      body as never,
    );
  }

  @Get("barcode/:code")
  barcode(@TenantId() tenantId: string, @Param("code") code: string) {
    return this.mobile.barcodeLookup(tenantId!, code);
  }

  @Get("crm")
  crm(@TenantId() tenantId: string) {
    return this.mobile.crmSummary(tenantId!);
  }

  @Get("sales")
  sales(@TenantId() tenantId: string) {
    return this.mobile.salesSummary(tenantId!);
  }

  @Get("service/tickets")
  serviceTickets(
    @TenantId() tenantId: string,
    @CurrentUser() user: { userId: string },
  ) {
    return this.mobile.serviceTickets(tenantId!, user.userId);
  }

  @Post("service/tickets/:id/photo")
  servicePhoto(
    @TenantId() tenantId: string,
    @Param("id") id: string,
    @Body() body: { photoBase64: string; caption?: string },
  ) {
    return this.mobile.attachServicePhoto(tenantId!, id, body);
  }

  @Get("manager/kpis")
  managerKpis(
    @TenantId() tenantId: string,
    @CurrentUser() user: { userId: string },
  ) {
    return this.mobile.managerKpis(tenantId!, user.userId);
  }

  @Get("inbox")
  inbox(@TenantId() tenantId: string, @CurrentUser() user: { userId: string }) {
    return this.mobile.managerKpis(tenantId!, user.userId);
  }

  @Post("sync")
  sync(
    @TenantId() tenantId: string,
    @CurrentUser() user: { userId: string },
    @Body()
    body: {
      actions: {
        id: string;
        type: string;
        endpoint: string;
        payload?: Record<string, unknown>;
      }[];
    },
  ) {
    return this.mobile.syncBatch(tenantId!, user.userId, body.actions ?? []);
  }
}
