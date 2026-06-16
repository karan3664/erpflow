import { Controller, Get, UseGuards } from "@nestjs/common";
import { ApiTags, ApiBearerAuth } from "@nestjs/swagger";
import { SubscriptionService } from "./subscription.service";
import { JwtAuthGuard } from "../../common/guards/auth.guard";
import { TenantId } from "../../common/decorators/current-user.decorator";

@ApiTags("Subscription")
@Controller({ path: "subscription", version: "1" })
export class SubscriptionController {
  constructor(private readonly subscriptionService: SubscriptionService) {}

  @Get("modules")
  listModules() {
    return this.subscriptionService.listModules();
  }

  @Get("plans")
  listPlans() {
    return this.subscriptionService.listPlans();
  }

  @Get("me")
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async mySubscription(@TenantId() tenantId: string) {
    return this.subscriptionService.getActiveSubscription(tenantId!);
  }
}
