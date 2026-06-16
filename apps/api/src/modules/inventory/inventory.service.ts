import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";

@Injectable()
export class InventoryService {
  constructor(private readonly prisma: PrismaService) {}

  async ensureDefaultWarehouse(tenantId: string) {
    let wh = await this.prisma.warehouse.findFirst({
      where: { tenantId, code: "MAIN" },
    });
    if (!wh) {
      wh = await this.prisma.warehouse.create({
        data: {
          tenantId,
          name: "Main Warehouse",
          code: "MAIN",
          isActive: true,
        },
      });
      await this.prisma.warehouseBin.create({
        data: {
          tenantId,
          warehouseId: wh.id,
          code: "DEFAULT",
          name: "Default Bin",
        },
      });
    }
    return wh;
  }

  async listCategories(tenantId: string) {
    return this.prisma.productCategory.findMany({
      where: { tenantId },
      include: { children: true },
      orderBy: { name: "asc" },
    });
  }

  async createCategory(
    tenantId: string,
    data: { name: string; parentId?: string },
  ) {
    return this.prisma.productCategory.create({ data: { tenantId, ...data } });
  }

  async listProducts(tenantId: string) {
    return this.prisma.product.findMany({
      where: { tenantId },
      include: { category: true, variants: true, stockItems: true },
      orderBy: { name: "asc" },
    });
  }

  async createProduct(tenantId: string, data: Record<string, unknown>) {
    return this.prisma.product.create({
      data: { tenantId, ...(data as object) } as never,
      include: { variants: true },
    });
  }

  async createVariant(
    tenantId: string,
    productId: string,
    data: Record<string, unknown>,
  ) {
    await this.assertProduct(tenantId, productId);
    return this.prisma.productVariant.create({
      data: { tenantId, productId, ...(data as object) } as never,
    });
  }

  async lookupBarcode(tenantId: string, barcode: string) {
    const product = await this.prisma.product.findFirst({
      where: { tenantId, barcode },
      include: { variants: true, stockItems: { include: { warehouse: true } } },
    });
    if (product) return { type: "product", item: product };
    const variant = await this.prisma.productVariant.findFirst({
      where: { tenantId, barcode },
      include: { product: true },
    });
    if (variant) return { type: "variant", item: variant };
    throw new NotFoundException("Barcode not found");
  }

  async listWarehouses(tenantId: string) {
    await this.ensureDefaultWarehouse(tenantId);
    return this.prisma.warehouse.findMany({
      where: { tenantId },
      include: { bins: true, stockItems: true },
    });
  }

  async createWarehouse(tenantId: string, data: Record<string, unknown>) {
    return this.prisma.warehouse.create({
      data: { tenantId, ...(data as object) } as never,
    });
  }

  async listStock(tenantId: string, warehouseId?: string) {
    return this.prisma.stockItem.findMany({
      where: { tenantId, ...(warehouseId ? { warehouseId } : {}) },
      include: { product: true, variant: true, warehouse: true, bin: true },
    });
  }

  async receiveStock(
    tenantId: string,
    userId: string,
    data: {
      productId: string;
      variantId?: string;
      warehouseId: string;
      quantity: number;
      batchNumber?: string;
      serialNumber?: string;
    },
  ) {
    await this.upsertStockItem(tenantId, data, data.quantity);
    return this.prisma.stockMovement.create({
      data: {
        tenantId,
        productId: data.productId,
        variantId: data.variantId,
        warehouseId: data.warehouseId,
        type: "IN",
        quantity: data.quantity,
        batchNumber: data.batchNumber,
        serialNumber: data.serialNumber,
        createdById: userId,
        notes: "Stock received",
      },
    });
  }

  async reserveStock(
    tenantId: string,
    productId: string,
    variantId: string | null,
    warehouseId: string,
    quantity: number,
    userId: string,
    refType: string,
    refId: string,
  ) {
    const item = await this.getStockItem(
      tenantId,
      productId,
      variantId,
      warehouseId,
    );
    const available = Number(item.quantity) - Number(item.reservedQty);
    if (available < quantity) {
      throw new BadRequestException(
        `Insufficient stock for product ${productId}`,
      );
    }
    await this.prisma.stockItem.update({
      where: { id: item.id },
      data: { reservedQty: { increment: quantity } },
    });
    return this.prisma.stockMovement.create({
      data: {
        tenantId,
        productId,
        variantId,
        warehouseId,
        type: "RESERVATION",
        quantity,
        referenceType: refType,
        referenceId: refId,
        createdById: userId,
      },
    });
  }

  async deductStock(
    tenantId: string,
    productId: string,
    variantId: string | null,
    warehouseId: string,
    quantity: number,
    userId: string,
    refType: string,
    refId: string,
  ) {
    const item = await this.getStockItem(
      tenantId,
      productId,
      variantId,
      warehouseId,
    );
    if (Number(item.quantity) < quantity) {
      throw new BadRequestException(
        `Insufficient stock for product ${productId}`,
      );
    }
    await this.prisma.stockItem.update({
      where: { id: item.id },
      data: {
        quantity: { decrement: quantity },
        reservedQty: {
          decrement: Math.min(Number(item.reservedQty), quantity),
        },
      },
    });
    return this.prisma.stockMovement.create({
      data: {
        tenantId,
        productId,
        variantId,
        warehouseId,
        type: "OUT",
        quantity,
        referenceType: refType,
        referenceId: refId,
        createdById: userId,
      },
    });
  }

  async listMovements(tenantId: string) {
    return this.prisma.stockMovement.findMany({
      where: { tenantId },
      include: { product: true, warehouse: true },
      orderBy: { createdAt: "desc" },
      take: 100,
    });
  }

  async createTransfer(
    tenantId: string,
    data: {
      fromWarehouseId: string;
      toWarehouseId: string;
      lines: { productId: string; variantId?: string; quantity: number }[];
      notes?: string;
    },
  ) {
    const count = await this.prisma.stockTransfer.count({
      where: { tenantId },
    });
    const transferNumber = `TR-${String(count + 1).padStart(5, "0")}`;
    return this.prisma.stockTransfer.create({
      data: {
        tenantId,
        transferNumber,
        fromWarehouseId: data.fromWarehouseId,
        toWarehouseId: data.toWarehouseId,
        notes: data.notes,
        lines: { create: data.lines },
      },
      include: { lines: true, fromWarehouse: true, toWarehouse: true },
    });
  }

  async receiveTransfer(tenantId: string, id: string, userId: string) {
    const transfer = await this.prisma.stockTransfer.findFirst({
      where: { id, tenantId },
      include: { lines: true },
    });
    if (!transfer) throw new NotFoundException("Transfer not found");
    if (transfer.status === "RECEIVED")
      throw new BadRequestException("Already received");
    for (const line of transfer.lines) {
      await this.deductStock(
        tenantId,
        line.productId,
        line.variantId,
        transfer.fromWarehouseId,
        Number(line.quantity),
        userId,
        "transfer",
        id,
      );
      await this.receiveStock(tenantId, userId, {
        productId: line.productId,
        variantId: line.variantId ?? undefined,
        warehouseId: transfer.toWarehouseId,
        quantity: Number(line.quantity),
        batchNumber: line.batchNumber ?? undefined,
      });
    }
    return this.prisma.stockTransfer.update({
      where: { id },
      data: { status: "RECEIVED" },
      include: { lines: true },
    });
  }

  async createAdjustment(
    tenantId: string,
    userId: string,
    data: {
      warehouseId: string;
      reason: string;
      lines: { productId: string; variantId?: string; quantity: number }[];
    },
  ) {
    const count = await this.prisma.stockAdjustment.count({
      where: { tenantId },
    });
    const adjustmentNumber = `ADJ-${String(count + 1).padStart(5, "0")}`;
    const adjustment = await this.prisma.stockAdjustment.create({
      data: {
        tenantId,
        adjustmentNumber,
        warehouseId: data.warehouseId,
        reason: data.reason,
        createdById: userId,
        lines: { create: data.lines },
      },
      include: { lines: true },
    });
    for (const line of data.lines) {
      const qty = Number(line.quantity);
      if (qty >= 0) {
        await this.receiveStock(tenantId, userId, {
          productId: line.productId,
          variantId: line.variantId,
          warehouseId: data.warehouseId,
          quantity: qty,
        });
      } else {
        await this.deductStock(
          tenantId,
          line.productId,
          line.variantId ?? null,
          data.warehouseId,
          Math.abs(qty),
          userId,
          "adjustment",
          adjustment.id,
        );
      }
    }
    return adjustment;
  }

  async inventoryDashboard(tenantId: string) {
    const [products, warehouses, stockItems, lowStock] = await Promise.all([
      this.prisma.product.count({ where: { tenantId, isActive: true } }),
      this.prisma.warehouse.count({ where: { tenantId } }),
      this.prisma.stockItem.findMany({
        where: { tenantId },
        include: { product: true },
      }),
      this.prisma.stockItem.findMany({
        where: { tenantId, quantity: { lte: 10 } },
        include: { product: true, warehouse: true },
      }),
    ]);
    const totalQty = stockItems.reduce((s, i) => s + Number(i.quantity), 0);
    const totalValue = stockItems.reduce(
      (s, i) => s + Number(i.quantity) * Number(i.product.unitPrice),
      0,
    );
    return {
      products,
      warehouses,
      totalQty,
      totalValue,
      lowStockCount: lowStock.length,
      lowStock,
    };
  }

  private async upsertStockItem(
    tenantId: string,
    data: {
      productId: string;
      variantId?: string;
      warehouseId: string;
      batchNumber?: string;
    },
    qty: number,
  ) {
    const existing = await this.prisma.stockItem.findFirst({
      where: {
        tenantId,
        productId: data.productId,
        variantId: data.variantId ?? null,
        warehouseId: data.warehouseId,
        batchNumber: data.batchNumber ?? null,
      },
    });
    if (existing) {
      return this.prisma.stockItem.update({
        where: { id: existing.id },
        data: { quantity: { increment: qty } },
      });
    }
    return this.prisma.stockItem.create({
      data: {
        tenantId,
        productId: data.productId,
        variantId: data.variantId,
        warehouseId: data.warehouseId,
        quantity: qty,
        batchNumber: data.batchNumber,
      },
    });
  }

  private async getStockItem(
    tenantId: string,
    productId: string,
    variantId: string | null,
    warehouseId: string,
  ) {
    const item = await this.prisma.stockItem.findFirst({
      where: { tenantId, productId, variantId, warehouseId },
    });
    if (!item)
      throw new BadRequestException(
        "Stock item not found — receive stock first",
      );
    return item;
  }

  private async assertProduct(tenantId: string, id: string) {
    const p = await this.prisma.product.findFirst({ where: { id, tenantId } });
    if (!p) throw new NotFoundException("Product not found");
    return p;
  }
}
