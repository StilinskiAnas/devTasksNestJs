/**
 * Auth Controller
 * =================
 * Handles authentication endpoints: register, login, refresh, logout.
 *
 * KEY CONCEPT: Controller Route Ordering
 * NestJS matches routes in the order they're defined. Since we have
 * a global JWT guard, most endpoints need @Public() to be accessible
 * without a token.
 *
 * KEY CONCEPT: @UseGuards() at Method Level
 * While JwtAuthGuard is global, LocalAuthGuard is applied only to
 * the login endpoint using @UseGuards(). This triggers the LocalStrategy
 * to validate email/password before the controller method runs.
 *
 * KEY CONCEPT: @HttpCode()
 * POST endpoints return 201 by default in NestJS. We override with
 * @HttpCode(200) for login/refresh since they don't create resources.
 */
import {
  Controller,
  Post,
  Body,
  UseGuards,
  HttpCode,
  HttpStatus,
  Req,
  Get,
  Query,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBody, ApiBearerAuth } from '@nestjs/swagger';
import { Request } from 'express';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { AuthResponseDto } from './dto/auth-response.dto';
import { LocalAuthGuard } from './guards/local-auth.guard';
import { JwtRefreshGuard } from './guards/jwt-refresh.guard';
import { Public } from '../common/decorators/public.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { ActiveUser } from '../common/interfaces/active-user.interface';
import { User } from '../users/entities/user.entity';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  /**
   * Register a new user account.
   *
   * @Public() — No JWT required for registration
   * Returns JWT access token + refresh token + user info
   */
  @Post('register')
  @Public()
  @ApiOperation({ summary: 'Register a new user account' })
  @ApiResponse({ status: 201, description: 'User registered successfully', type: AuthResponseDto })
  @ApiResponse({ status: 409, description: 'Email already exists' })
  register(@Body() registerDto: RegisterDto) {
    return this.authService.register(registerDto);
  }

  /**
   * Login with email and password.
   *
   * @Public() — No JWT required for login
   * @UseGuards(LocalAuthGuard) — Triggers LocalStrategy to validate credentials
   *
   * After LocalAuthGuard runs, the validated user is available at req.user.
   * The LoginDto is used only for Swagger documentation — actual validation
   * is done by Passport's LocalStrategy.
   */
  @Post('login')
  @Public()
  @UseGuards(LocalAuthGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Login with email and password' })
  @ApiBody({ type: LoginDto })
  @ApiResponse({ status: 200, description: 'Login successful', type: AuthResponseDto })
  @ApiResponse({ status: 401, description: 'Invalid credentials' })
  login(@Req() req: Request) {
    // req.user is set by LocalStrategy.validate()
    return this.authService.login(req.user as User);
  }

  /**
   * Refresh access token using a refresh token.
   *
   * @Public() — Uses its own guard (JwtRefreshGuard) instead of the global JWT guard
   * @UseGuards(JwtRefreshGuard) — Validates the refresh token via JwtRefreshStrategy
   *
   * Token rotation: The old refresh token is revoked and a new one is issued.
   */
  @Post('refresh')
  @Public()
  @UseGuards(JwtRefreshGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Refresh access token using refresh token' })
  @ApiBody({ type: RefreshTokenDto })
  @ApiResponse({ status: 200, description: 'Tokens refreshed', type: AuthResponseDto })
  @ApiResponse({ status: 401, description: 'Invalid or expired refresh token' })
  refresh(@Req() req: Request) {
    const user = req.user as ActiveUser & { refreshToken: string };
    return this.authService.refreshTokens(user.id, user.refreshToken);
  }

  /**
   * Logout: Revoke the user's refresh token.
   *
   * This is NOT @Public() — requires a valid JWT access token.
   * The user must be authenticated to logout (prevents anonymous token revocation).
   */
  @Post('logout')
  @ApiBearerAuth('access-token')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Logout and revoke refresh token' })
  @ApiResponse({ status: 200, description: 'Logged out successfully' })
  async logout(@CurrentUser() user: ActiveUser, @Body() body: RefreshTokenDto) {
    await this.authService.logout(user.id, body.refreshToken);
    return { message: 'Logged out successfully' };
  }

  /**
   * Verify email address.
   * In production, this would validate the token and mark the email as verified.
   */
  @Get('verify-email')
  @Public()
  @ApiOperation({ summary: 'Verify email address' })
  @ApiResponse({ status: 200, description: 'Email verified' })
  verifyEmail(@Query('token') token: string) {
    return this.authService.verifyEmail(token);
  }
}
