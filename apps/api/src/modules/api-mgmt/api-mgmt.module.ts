import { Module } from "@nestjs/common";
import { ApiMgmtController } from "./api-mgmt.controller";
import { ApiMgmtService } from "./api-mgmt.service";
import { SubscriptionModule } from "../subscription/subscription.module";
import { BrandingModule } from "../branding/branding.module";
import { ApiAccessGuard } from "../../common/guards/api-access.guard";

@Module({
  imports: [SubscriptionModule, BrandingModule],
  controllers: [ApiMgmtController],
  providers: [ApiMgmtService, ApiAccessGuard],
  exports: [ApiMgmtService],
})
export class ApiMgmtModule {}
