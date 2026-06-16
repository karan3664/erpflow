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
import { ManufacturingService } from "./manufacturing.service";

@ApiTags("Manufacturing")
@Controller({ path: "manufacturing", version: "1" })
@UseGuards(JwtAuthGuard, ModuleEntitlementGuard, RbacGuard)
@RequireModule("MANUFACTURING")
@ApiBearerAuth()
export class ManufacturingController {
  constructor(private readonly manufacturing: ManufacturingService) {}

  @Get("dashboard")
  @Permissions("manufacturing:read:orders")
  dashboard(@TenantId() tenantId: string) {
    return this.manufacturing.dashboard(tenantId!);
  }

  @Get("boms")
  @Permissions("manufacturing:read:boms")
  listBoms(@TenantId() tenantId: string) {
    return this.manufacturing.listBoms(tenantId!);
  }

  @Post("boms")
  @Permissions("manufacturing:write:boms")
  createBom(
    @TenantId() tenantId: string,
    @Body() body: Record<string, unknown>,
  ) {
    return this.manufacturing.createBom(tenantId!, body as never);
  }

  @Get("orders")
  @Permissions("manufacturing:read:orders")
  listOrders(@TenantId() tenantId: string) {
    return this.manufacturing.listProductionOrders(tenantId!);
  }

  @Post("orders")
  @Permissions("manufacturing:write:orders")
  createOrder(
    @TenantId() tenantId: string,
    @Body() body: Record<string, unknown>,
  ) {
    return this.manufacturing.createProductionOrder(tenantId!, body as never);
  }

  @Patch("orders/:id/start")
  @Permissions("manufacturing:write:orders")
  start(@TenantId() tenantId: string, @Param("id") id: string) {
    return this.manufacturing.startProduction(tenantId!, id);
  }

  @Patch("work-orders/:id/complete")
  @Permissions("manufacturing:write:orders")
  completeWo(@TenantId() tenantId: string, @Param("id") id: string) {
    return this.manufacturing.completeWorkOrder(tenantId!, id);
  }

  @Post("orders/:id/complete")
  @Permissions("manufacturing:write:orders")
  completeOrder(
    @TenantId() tenantId: string,
    @CurrentUser() user: { userId: string },
    @Param("id") id: string,
    @Body() body: { warehouseId?: string },
  ) {
    return this.manufacturing.completeProduction(
      tenantId!,
      user.userId,
      id,
      body.warehouseId,
    );
  }

  @Post("mrp/run")
  @Permissions("manufacturing:read:orders")
  runMrp(@TenantId() tenantId: string) {
    return this.manufacturing.runMrp(tenantId!);
  }
}
