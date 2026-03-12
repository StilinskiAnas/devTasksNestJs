/**
 * Local Auth Guard
 * ==================
 * Triggers the LocalStrategy to validate email/password during login.
 *
 * Usage:
 *   @UseGuards(LocalAuthGuard)
 *   @Post('login')
 *   login(@Request() req) { return this.authService.login(req.user); }
 *
 * When this guard runs:
 * 1. Passport extracts email/password from the request body
 * 2. LocalStrategy.validate() is called
 * 3. If valid, the user is attached to request.user
 * 4. If invalid, a 401 error is thrown
 */
import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

@Injectable()
export class LocalAuthGuard extends AuthGuard('local') {}
