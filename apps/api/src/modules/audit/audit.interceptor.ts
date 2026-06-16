import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from "@nestjs/common";
import { Observable, tap } from "rxjs";
import { AuditService } from "./audit.service";

@Injectable()
export class AuditInterceptor implements NestInterceptor {
  constructor(private readonly auditService: AuditService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const req = context.switchToHttp().getRequest();
    if (!["POST", "PUT", "PATCH", "DELETE"].includes(req.method)) {
      return next.handle();
    }

    const user = req.user;
    return next.handle().pipe(
      tap(async (body) => {
        try {
          await this.auditService.log({
            actorId: user?.userId ?? user?.platformUserId,
            actorType: user?.platformUserId ? "PLATFORM" : "TENANT",
            tenantId: user?.tenantId,
            action: `${req.method} ${req.route?.path ?? req.url}`,
            resource: req.route?.path ?? req.url,
            after: typeof body === "object" ? body : undefined,
            ipAddress: req.ip,
          });
        } catch {
          // non-blocking audit
        }
      }),
    );
  }
}
