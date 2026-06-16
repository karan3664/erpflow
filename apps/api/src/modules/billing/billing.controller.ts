import { Controller, Get, Post, Body, UseGuards } from "@nestjs/common";
import { ApiTags, ApiBearerAuth } from "@nestjs/swagger";
import { JwtAuthGuard } from "../../common/guards/auth.guard";
import { RbacGuard } from "../../common/guards/rbac.guard";
import { Permissions } from "../../common/decorators/permissions.decorator";
import { TenantId } from "../../common/decorators/current-user.decorator";
import { BillingService } from "./billing.service";

@ApiTags("Billing")
@Controller({ path: "billing", version: "1" })
@UseGuards(JwtAuthGuard, RbacGuard)
@ApiBearerAuth()
export class BillingController {
  constructor(private readonly billing: BillingService) {}

  @Post("checkout")
  @Permissions("admin:write:billing")
  checkout(
    @TenantId() tenantId: string,
    @Body() body: { planCode: string; provider: "STRIPE" | "RAZORPAY" },
  ) {
    return this.billing.createCheckout(tenantId!, body.planCode, body.provider);
  }

  @Post("checkout/mock-complete")
  @Permissions("admin:write:billing")
  mockComplete(
    @Body() body: { sessionId: string; provider: "STRIPE" | "RAZORPAY" },
  ) {
    return this.billing.simulateMockPayment(body.sessionId, body.provider);
  }

  @Get("payments")
  @Permissions("admin:read:settings")
  payments(@TenantId() tenantId: string) {
    return this.billing.listPayments(tenantId!);
  }
}
