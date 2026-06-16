import { Module } from "@nestjs/common";
import { MobileController } from "./mobile.controller";
import { MobileService } from "./mobile.service";
import { SubscriptionModule } from "../subscription/subscription.module";
import { HrmsModule } from "../hrms/hrms.module";
import { InventoryModule } from "../inventory/inventory.module";
import { WorkflowModule } from "../workflow/workflow.module";
import { MobileAccessGuard } from "../../common/guards/mobile-access.guard";

@Module({
  imports: [SubscriptionModule, HrmsModule, InventoryModule, WorkflowModule],
  controllers: [MobileController],
  providers: [MobileService, MobileAccessGuard],
  exports: [MobileService],
})
export class MobileModule {}
