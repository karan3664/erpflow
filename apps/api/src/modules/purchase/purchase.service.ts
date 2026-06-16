import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { InventoryService } from "../inventory/inventory.service";

@Injectable()
export class PurchaseService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly inventory: InventoryService,
  ) {}

  async listVendors(tenantId: string) {
    return this.prisma.vendor.findMany({
      where: { tenantId },
      orderBy: { name: "asc" },
    });
  }

  async createVendor(tenantId: string, data: Record<string, unknown>) {
    return this.prisma.vendor.create({
      data: { tenantId, ...(data as object) } as never,
    });
  }

  async listPurchaseRequests(tenantId: string) {
    return this.prisma.purchaseRequest.findMany({
      where: { tenantId },
      include: { lines: true },
      orderBy: { createdAt: "desc" },
    });
  }

  async createPurchaseRequest(
    tenantId: string,
    userId: string,
    data: {
      notes?: string;
      lines: {
        productId?: string;
        description: string;
        quantity: number;
        estimatedPrice?: number;
      }[];
    },
  ) {
    const count = await this.prisma.purchaseRequest.count({
      where: { tenantId },
    });
    const prNumber = `PR-${String(count + 1).padStart(5, "0")}`;
    return this.prisma.purchaseRequest.create({
      data: {
        tenantId,
        prNumber,
        requestedBy: userId,
        notes: data.notes,
        lines: { create: data.lines },
      },
      include: { lines: true },
    });
  }

  async approvePurchaseRequest(tenantId: string, id: string) {
    await this.assertPr(tenantId, id);
    return this.prisma.purchaseRequest.update({
      where: { id },
      data: { status: "APPROVED" },
      include: { lines: true },
    });
  }

  async listVendorQuotations(tenantId: string) {
    return this.prisma.vendorQuotation.findMany({
      where: { tenantId },
      include: { vendor: true, lines: true },
      orderBy: { createdAt: "desc" },
    });
  }

  async createVendorQuotation(
    tenantId: string,
    data: {
      vendorId: string;
      validUntil?: string;
      lines: { description: string; quantity: number; unitPrice: number }[];
    },
  ) {
    const count = await this.prisma.vendorQuotation.count({
      where: { tenantId },
    });
    const quoteNumber = `VQ-${String(count + 1).padStart(5, "0")}`;
    const lines = data.lines.map((l) => ({
      ...l,
      amount: l.quantity * l.unitPrice,
    }));
    const total = lines.reduce((s, l) => s + l.amount, 0);
    return this.prisma.vendorQuotation.create({
      data: {
        tenantId,
        vendorId: data.vendorId,
        quoteNumber,
        validUntil: data.validUntil ? new Date(data.validUntil) : undefined,
        total,
        lines: { create: lines },
      },
      include: { vendor: true, lines: true },
    });
  }

  async compareVendorQuotations(tenantId: string, vendorIds: string[]) {
    const quotes = await this.prisma.vendorQuotation.findMany({
      where: {
        tenantId,
        vendorId: { in: vendorIds },
        status: { in: ["DRAFT", "SUBMITTED"] },
      },
      include: { vendor: true, lines: true },
      orderBy: { total: "asc" },
    });
    return quotes
      .map((q) => ({
        vendorId: q.vendorId,
        vendorName: q.vendor.name,
        quoteNumber: q.quoteNumber,
        total: Number(q.total),
        rating: Number(q.vendor.rating),
        score: Number(q.vendor.rating) * 10 - Number(q.total) / 1000,
      }))
      .sort((a, b) => b.score - a.score);
  }

  async listPurchaseOrders(tenantId: string) {
    return this.prisma.purchaseOrder.findMany({
      where: { tenantId },
      include: { vendor: true, lines: true, grns: true },
      orderBy: { createdAt: "desc" },
    });
  }

  async createPurchaseOrder(
    tenantId: string,
    data: {
      vendorId: string;
      lines: {
        productId?: string;
        description: string;
        quantity: number;
        unitPrice: number;
        taxRate?: number;
      }[];
    },
  ) {
    const lineData = data.lines.map((l) => {
      const base = l.quantity * l.unitPrice;
      const tax = base * ((l.taxRate ?? 0) / 100);
      return { ...l, taxRate: l.taxRate ?? 0, amount: base + tax };
    });
    const subtotal = lineData.reduce((s, l) => s + l.quantity * l.unitPrice, 0);
    const total = lineData.reduce((s, l) => s + l.amount, 0);
    const count = await this.prisma.purchaseOrder.count({
      where: { tenantId },
    });
    const poNumber = `PO-${new Date().getFullYear()}-${String(count + 1).padStart(5, "0")}`;
    return this.prisma.purchaseOrder.create({
      data: {
        tenantId,
        poNumber,
        vendorId: data.vendorId,
        subtotal,
        taxAmount: total - subtotal,
        total,
        status: "SENT",
        lines: { create: lineData },
      },
      include: { vendor: true, lines: true },
    });
  }

  async createGrn(
    tenantId: string,
    userId: string,
    data: {
      purchaseOrderId: string;
      warehouseId?: string;
      lines: { productId: string; quantity: number; batchNumber?: string }[];
    },
  ) {
    const po = await this.prisma.purchaseOrder.findFirst({
      where: { id: data.purchaseOrderId, tenantId },
      include: { lines: true },
    });
    if (!po) throw new NotFoundException("Purchase order not found");

    const warehouse = data.warehouseId
      ? { id: data.warehouseId }
      : await this.inventory.ensureDefaultWarehouse(tenantId);

    const count = await this.prisma.goodsReceiptNote.count({
      where: { tenantId },
    });
    const grnNumber = `GRN-${String(count + 1).padStart(5, "0")}`;

    const grn = await this.prisma.goodsReceiptNote.create({
      data: {
        tenantId,
        grnNumber,
        purchaseOrderId: po.id,
        warehouseId: warehouse.id,
        status: "RECEIVED",
        receivedBy: userId,
        receivedAt: new Date(),
        lines: { create: data.lines },
      },
      include: { lines: true },
    });

    for (const line of data.lines) {
      await this.inventory.receiveStock(tenantId, userId, {
        productId: line.productId,
        warehouseId: warehouse.id,
        quantity: line.quantity,
        batchNumber: line.batchNumber,
      });
      const poLine = po.lines.find((l) => l.productId === line.productId);
      if (poLine) {
        await this.prisma.purchaseOrderLine.update({
          where: { id: poLine.id },
          data: { receivedQty: { increment: line.quantity } },
        });
      }
    }

    const updatedLines = await this.prisma.purchaseOrderLine.findMany({
      where: { purchaseOrderId: po.id },
    });
    const allReceived = updatedLines.every(
      (l) => !l.productId || Number(l.receivedQty) >= Number(l.quantity),
    );

    await this.prisma.purchaseOrder.update({
      where: { id: po.id },
      data: { status: allReceived ? "RECEIVED" : "PARTIAL" },
    });

    await this.prisma.vendor.update({
      where: { id: po.vendorId },
      data: { rating: { increment: 0.1 } },
    });

    return grn;
  }

  async listGrns(tenantId: string) {
    return this.prisma.goodsReceiptNote.findMany({
      where: { tenantId },
      include: { lines: true, purchaseOrder: { include: { vendor: true } } },
      orderBy: { createdAt: "desc" },
    });
  }

  async purchaseDashboard(tenantId: string) {
    const [vendors, pos, grns, pendingPrs] = await Promise.all([
      this.prisma.vendor.count({ where: { tenantId, isActive: true } }),
      this.prisma.purchaseOrder.count({ where: { tenantId } }),
      this.prisma.goodsReceiptNote.count({ where: { tenantId } }),
      this.prisma.purchaseRequest.count({
        where: { tenantId, status: "SUBMITTED" },
      }),
    ]);
    return { vendors, purchaseOrders: pos, grns, pendingRequests: pendingPrs };
  }

  private async assertPr(tenantId: string, id: string) {
    const pr = await this.prisma.purchaseRequest.findFirst({
      where: { id, tenantId },
    });
    if (!pr) throw new NotFoundException("Purchase request not found");
    return pr;
  }
}
