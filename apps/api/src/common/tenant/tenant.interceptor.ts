import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from "@nestjs/common";
import { Observable } from "rxjs";
import { tenantStorage } from "./tenant.context";

@Injectable()
export class TenantContextInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const req = context.switchToHttp().getRequest();
    const tenantId = req.user?.tenantId as string | undefined;
    const tenantSlug = req.headers["x-tenant-slug"] as string | undefined;

    if (!tenantId) return next.handle();

    return new Observable((subscriber) => {
      tenantStorage.run({ tenantId, tenantSlug }, () => {
        next.handle().subscribe(subscriber);
      });
    });
  }
}
