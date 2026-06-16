import { Module } from "@nestjs/common";
import { TenantSetupService } from "./tenant-setup.service";

@Module({
  providers: [TenantSetupService],
  exports: [TenantSetupService],
})
export class TenantModule {}
