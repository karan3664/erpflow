import { Module } from "@nestjs/common";
import { PlatformController } from "./platform.controller";
import { SubscriptionModule } from "../subscription/subscription.module";
import { AuditModule } from "../audit/audit.module";
import { HealthModule } from "../health/health.module";
import { StorageModule } from "../storage/storage.module";

@Module({
  imports: [SubscriptionModule, AuditModule, HealthModule, StorageModule],
  controllers: [PlatformController],
})
export class PlatformModule {}
