import { Module } from "@nestjs/common";
import { PurchaseController } from "./purchase.controller";
import { PurchaseService } from "./purchase.service";
import { InventoryModule } from "../inventory/inventory.module";
import { SubscriptionModule } from "../subscription/subscription.module";

@Module({
  imports: [InventoryModule, SubscriptionModule],
  controllers: [PurchaseController],
  providers: [PurchaseService],
  exports: [PurchaseService],
})
export class PurchaseModule {}
