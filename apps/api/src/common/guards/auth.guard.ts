import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
} from "@nestjs/common";
import { AuthGuard } from "@nestjs/passport";

@Injectable()
export class JwtAuthGuard extends AuthGuard("jwt") {
  handleRequest<T>(err: Error | null, user: T): T {
    if (err || !user) throw err || new UnauthorizedException();
    return user;
  }
}

@Injectable()
export class PlatformAuthGuard extends AuthGuard("platform-jwt") {
  handleRequest<T>(err: Error | null, user: T): T {
    if (err || !user)
      throw err || new UnauthorizedException("Platform auth required");
    return user;
  }
}
