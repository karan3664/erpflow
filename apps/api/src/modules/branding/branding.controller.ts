import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  UseGuards,
} from "@nestjs/common";
import { ApiTags, ApiBearerAuth } from "@nestjs/swagger";
import { JwtAuthGuard } from "../../common/guards/auth.guard";
import { RbacGuard } from "../../common/guards/rbac.guard";
import { Permissions } from "../../common/decorators/permissions.decorator";
import { TenantId } from "../../common/decorators/current-user.decorator";
import { BrandingService } from "./branding.service";

@ApiTags("White Label")
@Controller({ path: "branding", version: "1" })
@UseGuards(JwtAuthGuard, RbacGuard)
@ApiBearerAuth()
export class BrandingController {
  constructor(private readonly branding: BrandingService) {}

  @Get()
  @Permissions("admin:read:settings")
  get(@TenantId() tenantId: string) {
    return this.branding.getBranding(tenantId!);
  }

  @Patch()
  @Permissions("admin:write:settings")
  update(@TenantId() tenantId: string, @Body() body: Record<string, unknown>) {
    return this.branding.updateBranding(tenantId!, body);
  }

  @Post("email-templates")
  @Permissions("admin:write:settings")
  emailTemplate(
    @TenantId() tenantId: string,
    @Body() body: { key: string; subject: string; body: string },
  ) {
    return this.branding.updateEmailTemplate(tenantId!, body.key, {
      subject: body.subject,
      body: body.body,
    });
  }

  @Post("domains")
  @Permissions("admin:write:settings")
  addDomain(@TenantId() tenantId: string, @Body() body: { domain: string }) {
    return this.branding.addDomain(tenantId!, body.domain);
  }

  @Patch("domains/:id/verify")
  @Permissions("admin:write:settings")
  verify(@TenantId() tenantId: string, @Param("id") id: string) {
    return this.branding.verifyDomain(tenantId!, id);
  }

  @Delete("domains/:id")
  @Permissions("admin:write:settings")
  removeDomain(@TenantId() tenantId: string, @Param("id") id: string) {
    return this.branding.removeDomain(tenantId!, id);
  }
}
