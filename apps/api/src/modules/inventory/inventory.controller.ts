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
import { InventoryService } from "./inventory.service";

@ApiTags("Inventory")
@Controller({ path: "inventory", version: "1" })
@UseGuards(JwtAuthGuard, ModuleEntitlementGuard, RbacGuard)
@RequireModule("INVENTORY")
@ApiBearerAuth()
export class InventoryController {
  constructor(private readonly inventory: InventoryService) {}

  @Get("dashboard")
  @Permissions("inventory:read:products")
  dashboard(@TenantId() tenantId: string) {
    return this.inventory.inventoryDashboard(tenantId!);
  }

  @Get("categories")
  @Permissions("inventory:read:products")
  listCategories(@TenantId() tenantId: string) {
    return this.inventory.listCategories(tenantId!);
  }

  @Post("categories")
  @Permissions("inventory:write:products")
  createCategory(
    @TenantId() tenantId: string,
    @Body() body: Record<string, unknown>,
  ) {
    return this.inventory.createCategory(tenantId!, body as never);
  }

  @Get("products")
  @Permissions("inventory:read:products")
  listProducts(@TenantId() tenantId: string) {
    return this.inventory.listProducts(tenantId!);
  }

  @Post("products")
  @Permissions("inventory:write:products")
  createProduct(
    @TenantId() tenantId: string,
    @Body() body: Record<string, unknown>,
  ) {
    return this.inventory.createProduct(tenantId!, body);
  }

  @Post("products/:id/variants")
  @Permissions("inventory:write:products")
  createVariant(
    @TenantId() tenantId: string,
    @Param("id") productId: string,
    @Body() body: Record<string, unknown>,
  ) {
    return this.inventory.createVariant(tenantId!, productId, body);
  }

  @Get("barcode/:code")
  @Permissions("inventory:read:stock")
  lookupBarcode(@TenantId() tenantId: string, @Param("code") code: string) {
    return this.inventory.lookupBarcode(tenantId!, code);
  }

  @Get("warehouses")
  @Permissions("inventory:read:stock")
  listWarehouses(@TenantId() tenantId: string) {
    return this.inventory.listWarehouses(tenantId!);
  }

  @Post("warehouses")
  @Permissions("inventory:write:stock")
  createWarehouse(
    @TenantId() tenantId: string,
    @Body() body: Record<string, unknown>,
  ) {
    return this.inventory.createWarehouse(tenantId!, body);
  }

  @Get("stock")
  @Permissions("inventory:read:stock")
  listStock(
    @TenantId() tenantId: string,
    @Query("warehouseId") warehouseId?: string,
  ) {
    return this.inventory.listStock(tenantId!, warehouseId);
  }

  @Post("stock/receive")
  @Permissions("inventory:write:stock")
  receiveStock(
    @TenantId() tenantId: string,
    @CurrentUser() user: { userId: string },
    @Body() body: Record<string, unknown>,
  ) {
    return this.inventory.receiveStock(tenantId!, user.userId, body as never);
  }

  @Get("movements")
  @Permissions("inventory:read:stock")
  listMovements(@TenantId() tenantId: string) {
    return this.inventory.listMovements(tenantId!);
  }

  @Post("transfers")
  @Permissions("inventory:write:stock")
  createTransfer(
    @TenantId() tenantId: string,
    @Body() body: Record<string, unknown>,
  ) {
    return this.inventory.createTransfer(tenantId!, body as never);
  }

  @Patch("transfers/:id/receive")
  @Permissions("inventory:write:stock")
  receiveTransfer(
    @TenantId() tenantId: string,
    @Param("id") id: string,
    @CurrentUser() user: { userId: string },
  ) {
    return this.inventory.receiveTransfer(tenantId!, id, user.userId);
  }

  @Post("adjustments")
  @Permissions("inventory:write:stock")
  createAdjustment(
    @TenantId() tenantId: string,
    @CurrentUser() user: { userId: string },
    @Body() body: Record<string, unknown>,
  ) {
    return this.inventory.createAdjustment(
      tenantId!,
      user.userId,
      body as never,
    );
  }
}
