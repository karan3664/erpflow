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
import { PurchaseService } from "./purchase.service";

@ApiTags("Purchase")
@Controller({ path: "purchase", version: "1" })
@UseGuards(JwtAuthGuard, ModuleEntitlementGuard, RbacGuard)
@RequireModule("PURCHASE")
@ApiBearerAuth()
export class PurchaseController {
  constructor(private readonly purchase: PurchaseService) {}

  @Get("dashboard")
  @Permissions("purchase:read:vendors")
  dashboard(@TenantId() tenantId: string) {
    return this.purchase.purchaseDashboard(tenantId!);
  }

  @Get("vendors")
  @Permissions("purchase:read:vendors")
  listVendors(@TenantId() tenantId: string) {
    return this.purchase.listVendors(tenantId!);
  }

  @Post("vendors")
  @Permissions("purchase:write:vendors")
  createVendor(
    @TenantId() tenantId: string,
    @Body() body: Record<string, unknown>,
  ) {
    return this.purchase.createVendor(tenantId!, body);
  }

  @Get("requests")
  @Permissions("purchase:read:orders")
  listRequests(@TenantId() tenantId: string) {
    return this.purchase.listPurchaseRequests(tenantId!);
  }

  @Post("requests")
  @Permissions("purchase:write:orders")
  createRequest(
    @TenantId() tenantId: string,
    @CurrentUser() user: { userId: string },
    @Body() body: Record<string, unknown>,
  ) {
    return this.purchase.createPurchaseRequest(
      tenantId!,
      user.userId,
      body as never,
    );
  }

  @Patch("requests/:id/approve")
  @Permissions("purchase:write:orders")
  approveRequest(@TenantId() tenantId: string, @Param("id") id: string) {
    return this.purchase.approvePurchaseRequest(tenantId!, id);
  }

  @Get("quotations")
  @Permissions("purchase:read:orders")
  listQuotations(@TenantId() tenantId: string) {
    return this.purchase.listVendorQuotations(tenantId!);
  }

  @Post("quotations")
  @Permissions("purchase:write:orders")
  createQuotation(
    @TenantId() tenantId: string,
    @Body() body: Record<string, unknown>,
  ) {
    return this.purchase.createVendorQuotation(tenantId!, body as never);
  }

  @Get("quotations/compare")
  @Permissions("purchase:read:orders")
  compareQuotations(
    @TenantId() tenantId: string,
    @Query("vendorIds") vendorIds: string,
  ) {
    return this.purchase.compareVendorQuotations(
      tenantId!,
      vendorIds.split(","),
    );
  }

  @Get("orders")
  @Permissions("purchase:read:orders")
  listOrders(@TenantId() tenantId: string) {
    return this.purchase.listPurchaseOrders(tenantId!);
  }

  @Post("orders")
  @Permissions("purchase:write:orders")
  createOrder(
    @TenantId() tenantId: string,
    @Body() body: Record<string, unknown>,
  ) {
    return this.purchase.createPurchaseOrder(tenantId!, body as never);
  }

  @Get("grns")
  @Permissions("purchase:read:orders")
  listGrns(@TenantId() tenantId: string) {
    return this.purchase.listGrns(tenantId!);
  }

  @Post("grns")
  @Permissions("purchase:write:orders")
  createGrn(
    @TenantId() tenantId: string,
    @CurrentUser() user: { userId: string },
    @Body() body: Record<string, unknown>,
  ) {
    return this.purchase.createGrn(tenantId!, user.userId, body as never);
  }
}
