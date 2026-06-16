import { Module } from "@nestjs/common";
import { UsersController } from "./users.controller";
import { SubscriptionModule } from "../subscription/subscription.module";

@Module({
  imports: [SubscriptionModule],
  controllers: [UsersController],
})
export class UsersModule {}
