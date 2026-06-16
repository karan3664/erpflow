import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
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
import { SalesService } from "./sales.service";

@ApiTags("Sales")
@Controller({ path: "sales", version: "1" })
@UseGuards(JwtAuthGuard, ModuleEntitlementGuard, RbacGuard)
@RequireModule("SALES")
@ApiBearerAuth()
export class SalesController {
  constructor(private readonly sales: SalesService) {}

  @Get("customers")
  @Permissions("sales:read:customers")
  listCustomers(@TenantId() tenantId: string) {
    return this.sales.listCustomers(tenantId!);
  }

  @Post("customers")
  @Permissions("sales:write:customers")
  createCustomer(
    @TenantId() tenantId: string,
    @Body() body: Record<string, unknown>,
  ) {
    return this.sales.createCustomer(tenantId!, body);
  }

  @Get("quotations")
  @Permissions("sales:read:quotations")
  listQuotations(@TenantId() tenantId: string) {
    return this.sales.listQuotations(tenantId!);
  }

  @Post("quotations")
  @Permissions("sales:write:quotations")
  createQuotation(
    @TenantId() tenantId: string,
    @CurrentUser() user: { userId: string },
    @Body() body: Record<string, unknown>,
  ) {
    return this.sales.createQuotation(tenantId!, user.userId, body as never);
  }

  @Patch("quotations/:id/accept")
  @Permissions("sales:write:quotations")
  acceptQuotation(@TenantId() tenantId: string, @Param("id") id: string) {
    return this.sales.acceptQuotation(tenantId!, id);
  }

  @Get("orders")
  @Permissions("sales:read:orders")
  listOrders(@TenantId() tenantId: string) {
    return this.sales.listOrders(tenantId!);
  }

  @Post("orders/from-quote/:quotationId")
  @Permissions("sales:write:orders")
  createOrderFromQuote(
    @TenantId() tenantId: string,
    @Param("quotationId") quotationId: string,
  ) {
    return this.sales.createOrderFromQuote(tenantId!, quotationId);
  }

  @Patch("orders/:id/confirm")
  @Permissions("sales:write:orders")
  confirmOrder(
    @TenantId() tenantId: string,
    @Param("id") id: string,
    @CurrentUser() user: { userId: string },
  ) {
    return this.sales.confirmOrder(tenantId!, id, user.userId);
  }

  @Get("invoices")
  @Permissions("sales:read:invoices")
  listInvoices(@TenantId() tenantId: string) {
    return this.sales.listInvoices(tenantId!);
  }

  @Post("invoices/from-order/:orderId")
  @Permissions("sales:write:invoices")
  createInvoice(
    @TenantId() tenantId: string,
    @Param("orderId") orderId: string,
  ) {
    return this.sales.createInvoiceFromOrder(tenantId!, orderId);
  }

  @Get("invoices/:id/pdf")
  @Permissions("sales:read:invoices")
  invoicePdf(@TenantId() tenantId: string, @Param("id") id: string) {
    return this.sales.getInvoicePdf(tenantId!, id);
  }

  @Post("payments")
  @Permissions("sales:write:invoices")
  recordPayment(
    @TenantId() tenantId: string,
    @Body() body: Record<string, unknown>,
  ) {
    return this.sales.recordPayment(tenantId!, body as never);
  }

  @Post("pos")
  @Permissions("sales:write:orders")
  posTransaction(
    @TenantId() tenantId: string,
    @CurrentUser() user: { userId: string },
    @Body() body: Record<string, unknown>,
  ) {
    return this.sales.createPosTransaction(
      tenantId!,
      user.userId,
      body as never,
    );
  }

  @Get("targets")
  @Permissions("sales:read:orders")
  listTargets(@TenantId() tenantId: string) {
    return this.sales.listTargets(tenantId!);
  }

  @Post("targets")
  @Permissions("sales:write:orders")
  createTarget(
    @TenantId() tenantId: string,
    @Body() body: Record<string, unknown>,
  ) {
    return this.sales.createTarget(tenantId!, body);
  }

  @Get("reports")
  @Permissions("sales:read:orders")
  salesReport(@TenantId() tenantId: string) {
    return this.sales.salesReport(tenantId!);
  }
}
