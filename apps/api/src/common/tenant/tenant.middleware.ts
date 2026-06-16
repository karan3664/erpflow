import { Injectable, NestMiddleware } from "@nestjs/common";
import { Request, Response, NextFunction } from "express";
import { tenantStorage } from "./tenant.context";

@Injectable()
export class TenantContextMiddleware implements NestMiddleware {
  use(req: Request, _res: Response, next: NextFunction) {
    const slug = req.headers["x-tenant-slug"] as string | undefined;
    const tenantId = (req as Request & { user?: { tenantId?: string } }).user
      ?.tenantId;

    if (tenantId) {
      tenantStorage.run({ tenantId, tenantSlug: slug }, () => next());
    } else {
      next();
    }
  }
}
