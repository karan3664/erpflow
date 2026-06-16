import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { InventoryService } from "../inventory/inventory.service";

type LineInput = {
  productId?: string;
  variantId?: string;
  description: string;
  quantity: number;
  unitPrice: number;
  taxRate?: number;
};

@Injectable()
export class SalesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly inventory: InventoryService,
  ) {}

  async listCustomers(tenantId: string) {
    return this.prisma.customer.findMany({
      where: { tenantId },
      orderBy: { createdAt: "desc" },
    });
  }

  async createCustomer(tenantId: string, data: Record<string, unknown>) {
    return this.prisma.customer.create({
      data: { tenantId, ...(data as object) } as never,
    });
  }

  async listQuotations(tenantId: string) {
    return this.prisma.quotation.findMany({
      where: { tenantId },
      include: { customer: true, lines: true },
      orderBy: { createdAt: "desc" },
    });
  }

  async createQuotation(
    tenantId: string,
    userId: string,
    data: {
      customerId: string;
      lines: LineInput[];
      notes?: string;
      validUntil?: string;
    },
  ) {
    const { subtotal, taxAmount, total, lineData } = this.calcLines(data.lines);
    const count = await this.prisma.quotation.count({ where: { tenantId } });
    const quoteNumber = `QT-${new Date().getFullYear()}-${String(count + 1).padStart(5, "0")}`;
    return this.prisma.quotation.create({
      data: {
        tenantId,
        quoteNumber,
        customerId: data.customerId,
        subtotal,
        taxAmount,
        total,
        notes: data.notes,
        validUntil: data.validUntil ? new Date(data.validUntil) : undefined,
        createdById: userId,
        lines: { create: lineData },
      },
      include: { customer: true, lines: true },
    });
  }

  async acceptQuotation(tenantId: string, id: string) {
    const quote = await this.assertQuotation(tenantId, id);
    return this.prisma.quotation.update({
      where: { id },
      data: { status: "ACCEPTED" },
    });
  }

  async listOrders(tenantId: string) {
    return this.prisma.salesOrder.findMany({
      where: { tenantId },
      include: { customer: true, lines: true, quotation: true },
      orderBy: { createdAt: "desc" },
    });
  }

  async createOrderFromQuote(tenantId: string, quotationId: string) {
    const quote = await this.prisma.quotation.findFirst({
      where: { id: quotationId, tenantId },
      include: { lines: true },
    });
    if (!quote) throw new NotFoundException("Quotation not found");
    const count = await this.prisma.salesOrder.count({ where: { tenantId } });
    const orderNumber = `SO-${new Date().getFullYear()}-${String(count + 1).padStart(5, "0")}`;
    return this.prisma.salesOrder.create({
      data: {
        tenantId,
        orderNumber,
        customerId: quote.customerId,
        quotationId: quote.id,
        subtotal: quote.subtotal,
        taxAmount: quote.taxAmount,
        total: quote.total,
        lines: {
          create: quote.lines.map((l) => ({
            productId: l.productId,
            description: l.description,
            quantity: l.quantity,
            unitPrice: l.unitPrice,
            taxRate: l.taxRate,
            amount: l.amount,
          })),
        },
      },
      include: { customer: true, lines: true },
    });
  }

  async confirmOrder(tenantId: string, id: string, userId: string) {
    const order = await this.assertOrder(tenantId, id);
    if (order.status !== "DRAFT")
      throw new BadRequestException("Order already confirmed");
    const warehouse = await this.inventory.ensureDefaultWarehouse(tenantId);
    const lines = await this.prisma.salesOrderLine.findMany({
      where: { salesOrderId: id },
    });
    for (const line of lines) {
      if (!line.productId) continue;
      await this.inventory.reserveStock(
        tenantId,
        line.productId,
        line.variantId,
        warehouse.id,
        Number(line.quantity),
        userId,
        "sales_order",
        id,
      );
      await this.prisma.salesOrderLine.update({
        where: { id: line.id },
        data: { reservedQty: line.quantity },
      });
    }
    const updated = await this.prisma.salesOrder.update({
      where: { id },
      data: { status: "CONFIRMED", reservedAt: new Date() },
      include: { lines: true, customer: true },
    });
    await this.calculateCommission(tenantId, id, userId);
    return updated;
  }

  async listInvoices(tenantId: string) {
    return this.prisma.salesInvoice.findMany({
      where: { tenantId },
      include: { customer: true, lines: true, payments: true },
      orderBy: { createdAt: "desc" },
    });
  }

  async createInvoiceFromOrder(tenantId: string, salesOrderId: string) {
    const order = await this.prisma.salesOrder.findFirst({
      where: { id: salesOrderId, tenantId },
      include: { lines: true },
    });
    if (!order) throw new NotFoundException("Order not found");
    const count = await this.prisma.salesInvoice.count({ where: { tenantId } });
    const invoiceNumber = `INV-${new Date().getFullYear()}-${String(count + 1).padStart(5, "0")}`;
    return this.prisma.salesInvoice.create({
      data: {
        tenantId,
        invoiceNumber,
        customerId: order.customerId,
        salesOrderId: order.id,
        subtotal: order.subtotal,
        taxAmount: order.taxAmount,
        total: order.total,
        dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        lines: {
          create: order.lines.map((l) => ({
            productId: l.productId,
            description: l.description,
            quantity: l.quantity,
            unitPrice: l.unitPrice,
            taxRate: l.taxRate,
            amount: l.amount,
          })),
        },
      },
      include: { customer: true, lines: true },
    });
  }

  async getInvoicePdf(tenantId: string, id: string) {
    const invoice = await this.prisma.salesInvoice.findFirst({
      where: { id, tenantId },
      include: { customer: true, lines: true },
    });
    if (!invoice) throw new NotFoundException("Invoice not found");
    const html = `<!DOCTYPE html><html><head><title>Invoice ${invoice.invoiceNumber}</title>
<style>body{font-family:sans-serif;padding:40px}table{width:100%;border-collapse:collapse}td,th{border:1px solid #ddd;padding:8px}</style></head>
<body><h1>Invoice ${invoice.invoiceNumber}</h1>
<p>Customer: ${invoice.customer.name}</p>
<p>Status: ${invoice.status} | Total: ₹${invoice.total}</p>
<table><tr><th>Description</th><th>Qty</th><th>Price</th><th>Amount</th></tr>
${invoice.lines.map((l) => `<tr><td>${l.description}</td><td>${l.quantity}</td><td>${l.unitPrice}</td><td>${l.amount}</td></tr>`).join("")}
</table></body></html>`;
    return {
      invoiceNumber: invoice.invoiceNumber,
      html,
      contentType: "text/html",
    };
  }

  async recordPayment(
    tenantId: string,
    data: {
      invoiceId: string;
      amount: number;
      method?: string;
      reference?: string;
    },
  ) {
    const invoice = await this.prisma.salesInvoice.findFirst({
      where: { id: data.invoiceId, tenantId },
    });
    if (!invoice) throw new NotFoundException("Invoice not found");
    const payment = await this.prisma.salesPayment.create({
      data: {
        tenantId,
        invoiceId: invoice.id,
        customerId: invoice.customerId,
        amount: data.amount,
        method: (data.method as never) ?? "CASH",
        reference: data.reference,
      },
    });
    const paidAmount = Number(invoice.paidAmount) + data.amount;
    const status = paidAmount >= Number(invoice.total) ? "PAID" : "PARTIAL";
    await this.prisma.salesInvoice.update({
      where: { id: invoice.id },
      data: { paidAmount, status: status as never },
    });
    return payment;
  }

  async createPosTransaction(
    tenantId: string,
    userId: string,
    data: {
      customerId?: string;
      lines: {
        productId: string;
        variantId?: string;
        quantity: number;
        unitPrice: number;
      }[];
      paymentMethod?: string;
    },
  ) {
    const lines = data.lines.map((l) => ({
      ...l,
      amount: l.quantity * l.unitPrice,
    }));
    const subtotal = lines.reduce((s, l) => s + l.amount, 0);
    const count = await this.prisma.posTransaction.count({
      where: { tenantId },
    });
    const transactionNumber = `POS-${String(count + 1).padStart(6, "0")}`;
    const warehouse = await this.inventory.ensureDefaultWarehouse(tenantId);
    for (const line of lines) {
      await this.inventory.deductStock(
        tenantId,
        line.productId,
        line.variantId ?? null,
        warehouse.id,
        line.quantity,
        userId,
        "pos",
        transactionNumber,
      );
    }
    return this.prisma.posTransaction.create({
      data: {
        tenantId,
        transactionNumber,
        customerId: data.customerId,
        subtotal,
        taxAmount: 0,
        total: subtotal,
        paymentMethod: (data.paymentMethod as never) ?? "CASH",
        createdById: userId,
        lines: { create: lines },
      },
      include: { lines: { include: { product: true } } },
    });
  }

  async listTargets(tenantId: string) {
    return this.prisma.salesTarget.findMany({
      where: { tenantId },
      include: {
        user: { select: { id: true, firstName: true, lastName: true } },
      },
    });
  }

  async createTarget(tenantId: string, data: Record<string, unknown>) {
    return this.prisma.salesTarget.create({
      data: { tenantId, ...(data as object) } as never,
    });
  }

  async salesReport(tenantId: string) {
    const [orders, invoices, payments, targets] = await Promise.all([
      this.prisma.salesOrder.findMany({
        where: { tenantId, status: { not: "CANCELLED" } },
      }),
      this.prisma.salesInvoice.findMany({ where: { tenantId } }),
      this.prisma.salesPayment.findMany({ where: { tenantId } }),
      this.prisma.salesTarget.findMany({ where: { tenantId } }),
    ]);
    return {
      totalOrders: orders.length,
      orderValue: orders.reduce((s, o) => s + Number(o.total), 0),
      totalInvoices: invoices.length,
      invoicedValue: invoices.reduce((s, i) => s + Number(i.total), 0),
      collectedValue: payments.reduce((s, p) => s + Number(p.amount), 0),
      targets,
    };
  }

  private calcLines(lines: LineInput[]) {
    const lineData = lines.map((l) => {
      const amount = l.quantity * l.unitPrice;
      const tax = amount * ((l.taxRate ?? 0) / 100);
      return {
        productId: l.productId,
        description: l.description,
        quantity: l.quantity,
        unitPrice: l.unitPrice,
        taxRate: l.taxRate ?? 0,
        amount: amount + tax,
      };
    });
    const subtotal = lineData.reduce(
      (s, l) => s + Number(l.quantity) * Number(l.unitPrice),
      0,
    );
    const total = lineData.reduce((s, l) => s + Number(l.amount), 0);
    return { subtotal, taxAmount: total - subtotal, total, lineData };
  }

  private async calculateCommission(
    tenantId: string,
    orderId: string,
    userId: string,
  ) {
    const order = await this.prisma.salesOrder.findFirst({
      where: { id: orderId, tenantId },
    });
    if (!order) return;
    const rate = 5;
    const amount = (Number(order.total) * rate) / 100;
    await this.prisma.commission.create({
      data: { tenantId, userId, salesOrderId: orderId, amount, rate },
    });
    const target = await this.prisma.salesTarget.findFirst({
      where: { tenantId, userId, periodEnd: { gte: new Date() } },
    });
    if (target) {
      await this.prisma.salesTarget.update({
        where: { id: target.id },
        data: { achievedAmount: { increment: order.total } },
      });
    }
  }

  private async assertQuotation(tenantId: string, id: string) {
    const q = await this.prisma.quotation.findFirst({
      where: { id, tenantId },
    });
    if (!q) throw new NotFoundException("Quotation not found");
    return q;
  }

  private async assertOrder(tenantId: string, id: string) {
    const o = await this.prisma.salesOrder.findFirst({
      where: { id, tenantId },
    });
    if (!o) throw new NotFoundException("Order not found");
    return o;
  }
}
