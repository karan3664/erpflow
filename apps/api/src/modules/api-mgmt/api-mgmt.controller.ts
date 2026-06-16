import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  UseGuards,
  Headers,
} from "@nestjs/common";
import { ApiTags, ApiBearerAuth, ApiHeader } from "@nestjs/swagger";
import { JwtAuthGuard } from "../../common/guards/auth.guard";
import { RbacGuard } from "../../common/guards/rbac.guard";
import { ApiAccessGuard } from "../../common/guards/api-access.guard";
import { Permissions } from "../../common/decorators/permissions.decorator";
import { TenantId } from "../../common/decorators/current-user.decorator";
import { ApiMgmtService } from "./api-mgmt.service";

@ApiTags("API Management")
@Controller({ path: "api-mgmt", version: "1" })
@UseGuards(JwtAuthGuard, ApiAccessGuard, RbacGuard)
@ApiBearerAuth()
export class ApiMgmtController {
  constructor(private readonly apiMgmt: ApiMgmtService) {}

  @Get("keys")
  @Permissions("api:read:keys")
  listKeys(@TenantId() tenantId: string) {
    return this.apiMgmt.listKeys(tenantId!);
  }

  @Post("keys")
  @Permissions("api:write:keys")
  createKey(
    @TenantId() tenantId: string,
    @Body() body: { name: string; scopes?: string[]; rateLimitPerMin?: number },
  ) {
    return this.apiMgmt.createKey(tenantId!, body);
  }

  @Post("keys/:id/rotate")
  @Permissions("api:write:keys")
  rotate(@TenantId() tenantId: string, @Param("id") id: string) {
    return this.apiMgmt.rotateKey(tenantId!, id);
  }

  @Delete("keys/:id")
  @Permissions("api:write:keys")
  revoke(@TenantId() tenantId: string, @Param("id") id: string) {
    return this.apiMgmt.revokeKey(tenantId!, id);
  }

  @Get("usage")
  @Permissions("api:read:usage")
  usage(@TenantId() tenantId: string) {
    return this.apiMgmt.usageDashboard(tenantId!);
  }

  @Get("webhooks")
  @Permissions("api:read:webhooks")
  webhooks(@TenantId() tenantId: string) {
    return this.apiMgmt.listWebhooks(tenantId!);
  }

  @Post("webhooks")
  @Permissions("api:write:webhooks")
  createWebhook(
    @TenantId() tenantId: string,
    @Body() body: { url: string; events: string[] },
  ) {
    return this.apiMgmt.createWebhook(tenantId!, body);
  }

  @Post("webhooks/:id/test")
  @Permissions("api:write:webhooks")
  testWebhook(@TenantId() tenantId: string, @Param("id") id: string) {
    return this.apiMgmt.triggerTestEvent(tenantId!, id);
  }

  @Post("validate-key")
  @ApiHeader({ name: "X-API-Key", required: true })
  async validateKey(@Headers("x-api-key") apiKey: string) {
    const key = await this.apiMgmt.validateApiKey(apiKey);
    await this.apiMgmt.logUsage(
      key.tenantId,
      key.id,
      "/api-mgmt/validate-key",
      "POST",
      200,
    );
    return { valid: true, tenantId: key.tenantId, scopes: key.scopes };
  }
}
