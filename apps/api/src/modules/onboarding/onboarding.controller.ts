import { Controller, Get, Patch, Body, Param, UseGuards } from "@nestjs/common";
import { ApiTags, ApiBearerAuth } from "@nestjs/swagger";
import { JwtAuthGuard } from "../../common/guards/auth.guard";
import { RbacGuard } from "../../common/guards/rbac.guard";
import { Permissions } from "../../common/decorators/permissions.decorator";
import { TenantId } from "../../common/decorators/current-user.decorator";
import { OnboardingService, OnboardingStep } from "./onboarding.service";

@ApiTags("Onboarding")
@Controller({ path: "onboarding", version: "1" })
@UseGuards(JwtAuthGuard, RbacGuard)
@ApiBearerAuth()
export class OnboardingController {
  constructor(private readonly onboarding: OnboardingService) {}

  @Get()
  @Permissions("admin:read:settings")
  status(@TenantId() tenantId: string) {
    return this.onboarding.getStatus(tenantId!);
  }

  @Patch("steps/:step")
  @Permissions("admin:write:settings")
  completeStep(
    @TenantId() tenantId: string,
    @Param("step") step: OnboardingStep,
    @Body() body: Record<string, unknown>,
  ) {
    return this.onboarding.completeStep(tenantId!, step, body);
  }
}
