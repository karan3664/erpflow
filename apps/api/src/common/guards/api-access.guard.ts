import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from "@nestjs/common";
import { SubscriptionService } from "../../modules/subscription/subscription.service";

@Injectable()
export class ApiAccessGuard implements CanActivate {
  constructor(private readonly subscription: SubscriptionService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const { user } = context.switchToHttp().getRequest();
    if (!user?.tenantId) {
      throw new ForbiddenException({ code: "TENANT_REQUIRED" });
    }
    await this.subscription.enforceApiAccess(user.tenantId);
    return true;
  }
}
