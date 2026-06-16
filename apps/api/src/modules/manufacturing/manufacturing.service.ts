import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { InventoryService } from "../inventory/inventory.service";

@Injectable()
export class ManufacturingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly inventory: InventoryService,
  ) {}

  async dashboard(tenantId: string) {
    const [boms, orders, inProgress, completed] = await Promise.all([
      this.prisma.billOfMaterials.count({
        where: { tenantId, isActive: true },
      }),
      this.prisma.productionOrder.count({ where: { tenantId } }),
      this.prisma.productionOrder.count({
        where: { tenantId, status: "IN_PROGRESS" },
      }),
      this.prisma.productionOrder.count({
        where: { tenantId, status: "COMPLETED" },
      }),
    ]);
    return { boms, orders, inProgress, completed };
  }

  async listBoms(tenantId: string) {
    return this.prisma.billOfMaterials.findMany({
      where: { tenantId, isActive: true },
      include: {
        product: true,
        lines: { include: { componentProduct: true } },
      },
      orderBy: { createdAt: "desc" },
    });
  }

  async createBom(
    tenantId: string,
    data: {
      productId: string;
      name: string;
      lines: { componentProductId: string; quantity: number; unit?: string }[];
    },
  ) {
    const version =
      (await this.prisma.billOfMaterials.count({
        where: { tenantId, productId: data.productId },
      })) + 1;
    return this.prisma.billOfMaterials.create({
      data: {
        tenantId,
        productId: data.productId,
        name: data.name,
        version,
        lines: {
          create: data.lines.map((l) => ({
            componentProductId: l.componentProductId,
            quantity: l.quantity,
            unit: l.unit ?? "pcs",
          })),
        },
      },
      include: {
        lines: { include: { componentProduct: true } },
        product: true,
      },
    });
  }

  async listProductionOrders(tenantId: string) {
    return this.prisma.productionOrder.findMany({
      where: { tenantId },
      include: {
        product: true,
        bom: true,
        workOrders: { include: { assignedTo: true } },
      },
      orderBy: { createdAt: "desc" },
    });
  }

  async createProductionOrder(
    tenantId: string,
    data: {
      productId: string;
      bomId?: string;
      quantity: number;
      workOrders?: { name: string; sequence?: number }[];
    },
  ) {
    const count = await this.prisma.productionOrder.count({
      where: { tenantId },
    });
    const orderNumber = `PRO-${String(count + 1).padStart(5, "0")}`;
    const workOrders = data.workOrders ?? [
      { name: "Assembly", sequence: 1 },
      { name: "Quality Check", sequence: 2 },
    ];
    return this.prisma.productionOrder.create({
      data: {
        tenantId,
        orderNumber,
        productId: data.productId,
        bomId: data.bomId,
        quantity: data.quantity,
        status: "PLANNED",
        workOrders: {
          create: workOrders.map((w) => ({
            tenantId,
            name: w.name,
            sequence: w.sequence ?? 1,
          })),
        },
      },
      include: {
        workOrders: true,
        product: true,
        bom: { include: { lines: true } },
      },
    });
  }

  async startProduction(tenantId: string, orderId: string) {
    const order = await this.assertOrder(tenantId, orderId);
    if (order.status !== "PLANNED" && order.status !== "DRAFT") {
      throw new BadRequestException("Order cannot be started");
    }
    return this.prisma.productionOrder.update({
      where: { id: order.id },
      data: { status: "IN_PROGRESS", plannedStart: new Date() },
      include: { workOrders: true },
    });
  }

  async completeWorkOrder(tenantId: string, workOrderId: string) {
    const wo = await this.prisma.workOrder.findFirst({
      where: { id: workOrderId, tenantId },
    });
    if (!wo) throw new NotFoundException("Work order not found");
    return this.prisma.workOrder.update({
      where: { id: wo.id },
      data: { status: "DONE", completedAt: new Date() },
    });
  }

  async completeProduction(
    tenantId: string,
    userId: string,
    orderId: string,
    warehouseId?: string,
  ) {
    const order = await this.prisma.productionOrder.findFirst({
      where: { id: orderId, tenantId },
      include: {
        bom: { include: { lines: true } },
        workOrders: true,
      },
    });
    if (!order) throw new NotFoundException("Production order not found");
    if (order.status !== "IN_PROGRESS") {
      throw new BadRequestException("Production order is not in progress");
    }
    const pending = order.workOrders.filter((w) => w.status !== "DONE");
    if (pending.length > 0) {
      throw new BadRequestException("All work orders must be completed first");
    }

    const warehouse = warehouseId
      ? { id: warehouseId }
      : await this.inventory.ensureDefaultWarehouse(tenantId);
    const qty = Number(order.quantity);

    if (order.bom) {
      for (const line of order.bom.lines) {
        const consumeQty = Number(line.quantity) * qty;
        await this.inventory.deductStock(
          tenantId,
          line.componentProductId,
          null,
          warehouse.id,
          consumeQty,
          userId,
          "production_order",
          order.id,
        );
      }
    }

    await this.inventory.receiveStock(tenantId, userId, {
      productId: order.productId,
      warehouseId: warehouse.id,
      quantity: qty,
      batchNumber: `PRO-${order.orderNumber}`,
    });

    return this.prisma.productionOrder.update({
      where: { id: order.id },
      data: { status: "COMPLETED", completedAt: new Date() },
      include: { product: true, bom: { include: { lines: true } } },
    });
  }

  async runMrp(tenantId: string) {
    const openOrders = await this.prisma.productionOrder.findMany({
      where: { tenantId, status: { in: ["PLANNED", "IN_PROGRESS"] } },
      include: { bom: { include: { lines: true } } },
    });

    const warehouse = await this.inventory.ensureDefaultWarehouse(tenantId);
    const required = new Map<string, number>();

    for (const order of openOrders) {
      if (!order.bom) continue;
      const mult = Number(order.quantity);
      for (const line of order.bom.lines) {
        const key = line.componentProductId;
        required.set(
          key,
          (required.get(key) ?? 0) + Number(line.quantity) * mult,
        );
      }
    }

    const run = await this.prisma.mrpRun.create({
      data: { tenantId, status: "COMPLETED" },
    });

    const suggestions = [];
    for (const [productId, requiredQty] of required) {
      const stock = await this.prisma.stockItem.findFirst({
        where: { tenantId, productId, warehouseId: warehouse.id },
      });
      const available = stock ? Number(stock.quantity) : 0;
      const suggested = Math.max(0, requiredQty - available);
      const row = await this.prisma.mrpSuggestion.create({
        data: {
          tenantId,
          runId: run.id,
          productId,
          requiredQty,
          availableQty: available,
          suggestedQty: suggested,
        },
        include: { product: true },
      });
      suggestions.push(row);
    }

    return { run, suggestions };
  }

  private async assertOrder(tenantId: string, id: string) {
    const order = await this.prisma.productionOrder.findFirst({
      where: { id, tenantId },
    });
    if (!order) throw new NotFoundException("Production order not found");
    return order;
  }
}
