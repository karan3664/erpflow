import { Module } from "@nestjs/common";
import { HrmsController } from "./hrms.controller";
import { HrmsService } from "./hrms.service";
import { SubscriptionModule } from "../subscription/subscription.module";

@Module({
  imports: [SubscriptionModule],
  controllers: [HrmsController],
  providers: [HrmsService],
  exports: [HrmsService],
})
export class HrmsModule {}
