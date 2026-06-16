import { Module } from "@nestjs/common";
import { ManufacturingController } from "./manufacturing.controller";
import { ManufacturingService } from "./manufacturing.service";
import { InventoryModule } from "../inventory/inventory.module";
import { SubscriptionModule } from "../subscription/subscription.module";

@Module({
  imports: [InventoryModule, SubscriptionModule],
  controllers: [ManufacturingController],
  providers: [ManufacturingService],
  exports: [ManufacturingService],
})
export class ManufacturingModule {}
