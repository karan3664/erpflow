import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";

const DEFAULT_ACCOUNTS = [
  { code: "1000", name: "Cash", type: "ASSET" as const },
  { code: "1100", name: "Accounts Receivable", type: "ASSET" as const },
  { code: "1200", name: "Inventory", type: "ASSET" as const },
  { code: "2000", name: "Accounts Payable", type: "LIABILITY" as const },
  { code: "2100", name: "GST Payable", type: "LIABILITY" as const },
  { code: "3000", name: "Equity", type: "EQUITY" as const },
  { code: "4000", name: "Sales Revenue", type: "INCOME" as const },
  { code: "5000", name: "Cost of Goods Sold", type: "EXPENSE" as const },
  { code: "5100", name: "Operating Expenses", type: "EXPENSE" as const },
];

const DEFAULT_TAXES = [
  { name: "GST 18%", type: "GST" as const, rate: 18 },
  { name: "CGST 9%", type: "CGST" as const, rate: 9 },
  { name: "SGST 9%", type: "SGST" as const, rate: 9 },
  { name: "TDS 10%", type: "TDS" as const, rate: 10 },
];

@Injectable()
export class AccountsService {
  constructor(private readonly prisma: PrismaService) {}

  async ensureChartOfAccounts(tenantId: string) {
    const count = await this.prisma.chartOfAccount.count({
      where: { tenantId },
    });
    if (count > 0) return;
    await this.prisma.chartOfAccount.createMany({
      data: DEFAULT_ACCOUNTS.map((a) => ({ tenantId, ...a })),
    });
    await this.prisma.taxConfig.createMany({
      data: DEFAULT_TAXES.map((t) => ({ tenantId, ...t })),
    });
  }

  async listAccounts(tenantId: string) {
    await this.ensureChartOfAccounts(tenantId);
    return this.prisma.chartOfAccount.findMany({
      where: { tenantId },
      orderBy: { code: "asc" },
    });
  }

  async createAccount(tenantId: string, data: Record<string, unknown>) {
    return this.prisma.chartOfAccount.create({
      data: { tenantId, ...(data as object) } as never,
    });
  }

  async listTaxConfigs(tenantId: string) {
    await this.ensureChartOfAccounts(tenantId);
    return this.prisma.taxConfig.findMany({
      where: { tenantId, isActive: true },
    });
  }

  async listJournalEntries(tenantId: string) {
    return this.prisma.journalEntry.findMany({
      where: { tenantId },
      include: { lines: { include: { account: true } } },
      orderBy: { createdAt: "desc" },
    });
  }

  async createJournalEntry(
    tenantId: string,
    userId: string,
    data: {
      description?: string;
      date?: string;
      referenceType?: string;
      referenceId?: string;
      lines: {
        accountId: string;
        debit?: number;
        credit?: number;
        description?: string;
      }[];
    },
  ) {
    await this.ensureChartOfAccounts(tenantId);
    const totalDebit = data.lines.reduce((s, l) => s + (l.debit ?? 0), 0);
    const totalCredit = data.lines.reduce((s, l) => s + (l.credit ?? 0), 0);
    if (Math.abs(totalDebit - totalCredit) > 0.01) {
      throw new BadRequestException("Journal entry must balance");
    }
    const count = await this.prisma.journalEntry.count({ where: { tenantId } });
    const entryNumber = `JE-${String(count + 1).padStart(5, "0")}`;
    return this.prisma.journalEntry.create({
      data: {
        tenantId,
        entryNumber,
        description: data.description,
        date: data.date ? new Date(data.date) : new Date(),
        referenceType: data.referenceType,
        referenceId: data.referenceId,
        createdBy: userId,
        lines: { create: data.lines },
      },
      include: { lines: { include: { account: true } } },
    });
  }

  async postJournalEntry(tenantId: string, id: string) {
    const entry = await this.prisma.journalEntry.findFirst({
      where: { id, tenantId },
    });
    if (!entry) throw new NotFoundException("Journal entry not found");
    if (entry.status === "POSTED")
      throw new BadRequestException("Already posted");
    return this.prisma.journalEntry.update({
      where: { id },
      data: { status: "POSTED", postedAt: new Date() },
      include: { lines: { include: { account: true } } },
    });
  }

  async trialBalance(tenantId: string) {
    await this.ensureChartOfAccounts(tenantId);
    const accounts = await this.prisma.chartOfAccount.findMany({
      where: { tenantId, isActive: true },
      include: {
        journalLines: {
          where: { entry: { status: "POSTED" } },
        },
      },
    });
    return accounts.map((a) => {
      const debit = a.journalLines.reduce((s, l) => s + Number(l.debit), 0);
      const credit = a.journalLines.reduce((s, l) => s + Number(l.credit), 0);
      return {
        code: a.code,
        name: a.name,
        type: a.type,
        debit,
        credit,
        balance: debit - credit,
      };
    });
  }

  async arApTracking(tenantId: string) {
    const [invoices, payments, pos] = await Promise.all([
      this.prisma.salesInvoice.findMany({ where: { tenantId } }),
      this.prisma.salesPayment.findMany({ where: { tenantId } }),
      this.prisma.purchaseOrder.findMany({
        where: { tenantId, status: { not: "CANCELLED" } },
      }),
    ]);
    const arTotal = invoices.reduce(
      (s, i) => s + Number(i.total) - Number(i.paidAmount),
      0,
    );
    const apTotal = pos.reduce((s, p) => s + Number(p.total), 0);
    return {
      accountsReceivable: arTotal,
      accountsPayable: apTotal,
      invoiceCount: invoices.length,
      paymentCount: payments.length,
      openInvoices: invoices.filter((i) => i.status !== "PAID").length,
    };
  }

  async financialReports(tenantId: string) {
    const tb = await this.trialBalance(tenantId);
    const income = tb
      .filter((a) => a.type === "INCOME")
      .reduce((s, a) => s + a.credit - a.debit, 0);
    const expenses = tb
      .filter((a) => a.type === "EXPENSE")
      .reduce((s, a) => s + a.debit - a.credit, 0);
    const assets = tb
      .filter((a) => a.type === "ASSET")
      .reduce((s, a) => s + a.balance, 0);
    const liabilities = tb
      .filter((a) => a.type === "LIABILITY")
      .reduce((s, a) => s + a.credit - a.debit, 0);
    const equity = tb
      .filter((a) => a.type === "EQUITY")
      .reduce((s, a) => s + a.credit - a.debit, 0);
    const netIncome = income - expenses;
    return {
      profitAndLoss: { income, expenses, netIncome },
      balanceSheet: { assets, liabilities, equity, total: assets },
      cashFlow: {
        operating: netIncome,
        investing: 0,
        financing: 0,
        net: netIncome,
      },
    };
  }

  async listBankAccounts(tenantId: string) {
    return this.prisma.bankAccount.findMany({ where: { tenantId } });
  }

  async createBankAccount(tenantId: string, data: Record<string, unknown>) {
    return this.prisma.bankAccount.create({
      data: { tenantId, ...(data as object) } as never,
    });
  }

  async reconcileBank(
    tenantId: string,
    data: {
      bankAccountId: string;
      statementDate: string;
      statementBalance: number;
    },
  ) {
    const account = await this.prisma.bankAccount.findFirst({
      where: { id: data.bankAccountId, tenantId },
    });
    if (!account) throw new NotFoundException("Bank account not found");
    const bookBalance = Number(account.balance);
    const difference = data.statementBalance - bookBalance;
    return this.prisma.bankReconciliation.create({
      data: {
        tenantId,
        bankAccountId: data.bankAccountId,
        statementDate: new Date(data.statementDate),
        statementBalance: data.statementBalance,
        bookBalance,
        difference,
      },
    });
  }

  async autoJournalFromSalesInvoice(
    tenantId: string,
    userId: string,
    invoiceId: string,
  ) {
    await this.ensureChartOfAccounts(tenantId);
    const invoice = await this.prisma.salesInvoice.findFirst({
      where: { id: invoiceId, tenantId },
    });
    if (!invoice) throw new NotFoundException("Invoice not found");
    const accounts = await this.prisma.chartOfAccount.findMany({
      where: { tenantId },
    });
    const ar = accounts.find((a) => a.code === "1100");
    const revenue = accounts.find((a) => a.code === "4000");
    const gst = accounts.find((a) => a.code === "2100");
    if (!ar || !revenue)
      throw new BadRequestException("Chart of accounts incomplete");
    const lines = [
      { accountId: ar.id, debit: Number(invoice.total), credit: 0 },
      { accountId: revenue.id, debit: 0, credit: Number(invoice.subtotal) },
    ];
    if (gst && Number(invoice.taxAmount) > 0) {
      lines.push({
        accountId: gst.id,
        debit: 0,
        credit: Number(invoice.taxAmount),
      });
    }
    const entry = await this.createJournalEntry(tenantId, userId, {
      description: `Auto journal for invoice ${invoice.invoiceNumber}`,
      referenceType: "sales_invoice",
      referenceId: invoiceId,
      lines,
    });
    return this.postJournalEntry(tenantId, entry.id);
  }

  async autoJournalFromPayment(
    tenantId: string,
    userId: string,
    paymentId: string,
  ) {
    await this.ensureChartOfAccounts(tenantId);
    const payment = await this.prisma.salesPayment.findFirst({
      where: { id: paymentId, tenantId },
    });
    if (!payment) throw new NotFoundException("Payment not found");
    const accounts = await this.prisma.chartOfAccount.findMany({
      where: { tenantId },
    });
    const cash = accounts.find((a) => a.code === "1000");
    const ar = accounts.find((a) => a.code === "1100");
    if (!cash || !ar)
      throw new BadRequestException("Chart of accounts incomplete");
    const entry = await this.createJournalEntry(tenantId, userId, {
      description: `Payment received`,
      lines: [
        { accountId: cash.id, debit: Number(payment.amount), credit: 0 },
        { accountId: ar.id, debit: 0, credit: Number(payment.amount) },
      ],
    });
    return this.postJournalEntry(tenantId, entry.id);
  }
}
