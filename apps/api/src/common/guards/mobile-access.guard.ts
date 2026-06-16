import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from "@nestjs/common";
import { SubscriptionService } from "../../modules/subscription/subscription.service";

@Injectable()
export class MobileAccessGuard implements CanActivate {
  constructor(private readonly subscription: SubscriptionService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const { user } = context.switchToHttp().getRequest();
    if (!user?.tenantId) {
      throw new ForbiddenException({ code: "TENANT_REQUIRED" });
    }
    await this.subscription.enforceMobileAccess(user.tenantId);
    return true;
  }
}
