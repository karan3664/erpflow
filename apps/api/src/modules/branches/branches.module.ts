import { Module } from "@nestjs/common";
import { BranchesController } from "./branches.controller";
import { SubscriptionModule } from "../subscription/subscription.module";

@Module({
  imports: [SubscriptionModule],
  controllers: [BranchesController],
})
export class BranchesModule {}
