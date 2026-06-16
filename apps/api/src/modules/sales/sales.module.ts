import { Module, forwardRef } from "@nestjs/common";
import { SalesController } from "./sales.controller";
import { SalesService } from "./sales.service";
import { InventoryModule } from "../inventory/inventory.module";
import { SubscriptionModule } from "../subscription/subscription.module";

@Module({
  imports: [forwardRef(() => InventoryModule), SubscriptionModule],
  controllers: [SalesController],
  providers: [SalesService],
  exports: [SalesService],
})
export class SalesModule {}
