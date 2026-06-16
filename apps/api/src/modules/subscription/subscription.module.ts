import { Module } from "@nestjs/common";
import { SubscriptionService } from "./subscription.service";
import { SubscriptionController } from "./subscription.controller";
import { BillingService } from "./billing.service";

@Module({
  controllers: [SubscriptionController],
  providers: [SubscriptionService, BillingService],
  exports: [SubscriptionService, BillingService],
})
export class SubscriptionModule {}
