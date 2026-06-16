import { Controller, Get, Post, Body, Param, UseGuards } from "@nestjs/common";
import { ApiTags, ApiBearerAuth } from "@nestjs/swagger";
import { JwtAuthGuard } from "../../common/guards/auth.guard";
import { RbacGuard } from "../../common/guards/rbac.guard";
import { ModuleEntitlementGuard } from "../../common/guards/module-entitlement.guard";
import { Permissions } from "../../common/decorators/permissions.decorator";
import { RequireModule } from "../../common/decorators/module.decorator";
import {
  TenantId,
  CurrentUser,
} from "../../common/decorators/current-user.decorator";
import { DocumentsService } from "./documents.service";

@ApiTags("Documents")
@Controller({ path: "documents", version: "1" })
@UseGuards(JwtAuthGuard, ModuleEntitlementGuard, RbacGuard)
@RequireModule("DOCUMENTS")
@ApiBearerAuth()
export class DocumentsController {
  constructor(private readonly documents: DocumentsService) {}

  @Get()
  @Permissions("documents:read:library")
  list(@TenantId() tenantId: string) {
    return this.documents.list(tenantId!);
  }

  @Post("upload")
  @Permissions("documents:write:library")
  upload(
    @TenantId() tenantId: string,
    @CurrentUser() user: { userId: string },
    @Body() body: Record<string, unknown>,
  ) {
    return this.documents.upload(tenantId!, user.userId, body as never);
  }

  @Post(":id/versions")
  @Permissions("documents:write:library")
  addVersion(
    @TenantId() tenantId: string,
    @CurrentUser() user: { userId: string },
    @Param("id") id: string,
    @Body() body: { contentBase64?: string; signatureData?: string },
  ) {
    return this.documents.addVersion(tenantId!, user.userId, id, body);
  }

  @Get("expiry-alerts")
  @Permissions("documents:read:library")
  expiryAlerts(@TenantId() tenantId: string) {
    return this.documents.expiryAlerts(tenantId!);
  }

  @Post("mark-expired")
  @Permissions("documents:write:library")
  markExpired(@TenantId() tenantId: string) {
    return this.documents.markExpired(tenantId!);
  }
}
