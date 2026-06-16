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
import { AccountsService } from "./accounts.service";

@ApiTags("Accounts")
@Controller({ path: "accounts", version: "1" })
@UseGuards(JwtAuthGuard, ModuleEntitlementGuard, RbacGuard)
@RequireModule("ACCOUNTS")
@ApiBearerAuth()
export class AccountsController {
  constructor(private readonly accounts: AccountsService) {}

  @Get("chart")
  @Permissions("accounts:read:ledger")
  chart(@TenantId() tenantId: string) {
    return this.accounts.listAccounts(tenantId!);
  }

  @Post("chart")
  @Permissions("accounts:write:ledger")
  createAccount(
    @TenantId() tenantId: string,
    @Body() body: Record<string, unknown>,
  ) {
    return this.accounts.createAccount(tenantId!, body);
  }

  @Get("tax-config")
  @Permissions("accounts:read:ledger")
  taxConfig(@TenantId() tenantId: string) {
    return this.accounts.listTaxConfigs(tenantId!);
  }

  @Get("journal")
  @Permissions("accounts:read:ledger")
  journal(@TenantId() tenantId: string) {
    return this.accounts.listJournalEntries(tenantId!);
  }

  @Post("journal")
  @Permissions("accounts:write:ledger")
  createJournal(
    @TenantId() tenantId: string,
    @CurrentUser() user: { userId: string },
    @Body() body: Record<string, unknown>,
  ) {
    return this.accounts.createJournalEntry(
      tenantId!,
      user.userId,
      body as never,
    );
  }

  @Patch("journal/:id/post")
  @Permissions("accounts:write:ledger")
  postJournal(@TenantId() tenantId: string, @Param("id") id: string) {
    return this.accounts.postJournalEntry(tenantId!, id);
  }

  @Get("trial-balance")
  @Permissions("accounts:read:reports")
  trialBalance(@TenantId() tenantId: string) {
    return this.accounts.trialBalance(tenantId!);
  }

  @Get("ar-ap")
  @Permissions("accounts:read:reports")
  arAp(@TenantId() tenantId: string) {
    return this.accounts.arApTracking(tenantId!);
  }

  @Get("reports")
  @Permissions("accounts:read:reports")
  reports(@TenantId() tenantId: string) {
    return this.accounts.financialReports(tenantId!);
  }

  @Get("bank-accounts")
  @Permissions("accounts:read:ledger")
  bankAccounts(@TenantId() tenantId: string) {
    return this.accounts.listBankAccounts(tenantId!);
  }

  @Post("bank-accounts")
  @Permissions("accounts:write:ledger")
  createBank(
    @TenantId() tenantId: string,
    @Body() body: Record<string, unknown>,
  ) {
    return this.accounts.createBankAccount(tenantId!, body);
  }

  @Post("bank-reconciliation")
  @Permissions("accounts:write:ledger")
  reconcile(
    @TenantId() tenantId: string,
    @Body() body: Record<string, unknown>,
  ) {
    return this.accounts.reconcileBank(tenantId!, body as never);
  }

  @Post("auto-journal/invoice/:invoiceId")
  @Permissions("accounts:write:ledger")
  autoInvoiceJournal(
    @TenantId() tenantId: string,
    @CurrentUser() user: { userId: string },
    @Param("invoiceId") invoiceId: string,
  ) {
    return this.accounts.autoJournalFromSalesInvoice(
      tenantId!,
      user.userId,
      invoiceId,
    );
  }

  @Post("auto-journal/payment/:paymentId")
  @Permissions("accounts:write:ledger")
  autoPaymentJournal(
    @TenantId() tenantId: string,
    @CurrentUser() user: { userId: string },
    @Param("paymentId") paymentId: string,
  ) {
    return this.accounts.autoJournalFromPayment(
      tenantId!,
      user.userId,
      paymentId,
    );
  }
}
