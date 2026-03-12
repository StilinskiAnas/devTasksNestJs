/**
 * JWT Refresh Guard
 * ===================
 * Triggers the JwtRefreshStrategy to validate refresh tokens.
 *
 * Used on the POST /auth/refresh endpoint to verify the refresh token
 * before issuing new access and refresh tokens.
 */
import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

@Injectable()
export class JwtRefreshGuard extends AuthGuard('jwt-refresh') {}
