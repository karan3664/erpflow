import {
  Controller,
  Post,
  Body,
  Get,
  Delete,
  Param,
  UseGuards,
  HttpCode,
  HttpStatus,
} from "@nestjs/common";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";
import { AuthService } from "./auth.service";
import {
  LoginDto,
  RegisterDto,
  RefreshTokenDto,
  MfaVerifyDto,
  PlatformLoginDto,
  ForgotPasswordDto,
  ResetPasswordDto,
  OtpRequestDto,
  OtpVerifyDto,
  MfaSetupConfirmDto,
} from "./dto/auth.dto";
import { JwtAuthGuard } from "../../common/guards/auth.guard";
import { CurrentUser } from "../../common/decorators/current-user.decorator";

@ApiTags("Auth")
@Controller({ path: "auth", version: "1" })
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Get("plans")
  @ApiOperation({ summary: "List available plans for registration" })
  plans() {
    return this.authService.getPlans();
  }

  @Post("register")
  @ApiOperation({ summary: "Register new tenant and admin user" })
  register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  @Post("login")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Tenant user login" })
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto.email, dto.password, dto.tenantSlug);
  }

  @Post("platform/login")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Super Admin login" })
  platformLogin(@Body() dto: PlatformLoginDto) {
    return this.authService.platformLogin(dto.email, dto.password);
  }

  @Post("mfa/verify")
  @HttpCode(HttpStatus.OK)
  verifyMfa(@Body() dto: MfaVerifyDto) {
    return this.authService.verifyMfa(dto.mfaToken, dto.code);
  }

  @Post("forgot-password")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Request password reset OTP" })
  forgotPassword(@Body() dto: ForgotPasswordDto) {
    return this.authService.requestPasswordReset(dto.email, dto.tenantSlug);
  }

  @Post("reset-password")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Reset password with OTP" })
  resetPassword(@Body() dto: ResetPasswordDto) {
    return this.authService.resetPassword(
      dto.email,
      dto.tenantSlug,
      dto.code,
      dto.newPassword,
    );
  }

  @Post("otp/request")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Request OTP login code" })
  requestOtp(@Body() dto: OtpRequestDto) {
    return this.authService.requestOtpLogin(dto.email, dto.tenantSlug);
  }

  @Post("otp/verify")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Verify OTP and login" })
  verifyOtp(@Body() dto: OtpVerifyDto) {
    return this.authService.verifyOtpLogin(dto.email, dto.tenantSlug, dto.code);
  }

  @Post("mfa/setup")
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Initialize MFA (returns TOTP secret)" })
  setupMfa(@CurrentUser() user: { userId: string; tenantId: string }) {
    return this.authService.setupMfa(user.userId, user.tenantId);
  }

  @Post("mfa/confirm")
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Confirm MFA setup with TOTP code" })
  confirmMfa(
    @CurrentUser() user: { userId: string; tenantId: string },
    @Body() dto: MfaSetupConfirmDto,
  ) {
    return this.authService.confirmMfa(user.userId, user.tenantId, dto.code);
  }

  @Post("refresh")
  @HttpCode(HttpStatus.OK)
  refresh(@Body() dto: RefreshTokenDto) {
    return this.authService.refresh(dto.refreshToken);
  }

  @Post("logout")
  @HttpCode(HttpStatus.OK)
  logout(@Body() dto: RefreshTokenDto) {
    return this.authService.logout(dto.refreshToken);
  }

  @Get("sessions")
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  sessions(@CurrentUser() user: { userId: string; tenantId: string }) {
    return this.authService.getSessions(user.userId, user.tenantId);
  }

  @Delete("sessions/:id")
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async revokeSession(
    @Param("id") id: string,
    @CurrentUser() user: { userId: string; tenantId: string },
  ) {
    await this.authService.revokeSession(id, user.userId, user.tenantId);
    return { success: true };
  }
}
