/**
 * JWT Refresh Strategy (Passport.js)
 * =====================================
 * Validates JWT refresh tokens for the token refresh endpoint.
 *
 * KEY CONCEPT: Multiple JWT Strategies
 * You can have multiple JWT strategies with different configurations:
 * - 'jwt': Validates access tokens (short-lived, from Authorization header)
 * - 'jwt-refresh': Validates refresh tokens (long-lived, from request body)
 *
 * Each strategy uses a DIFFERENT secret key, so:
 * - Access tokens can't be used as refresh tokens (different signature)
 * - Refresh tokens can't be used as access tokens
 *
 * KEY CONCEPT: passReqToCallback
 * Setting passReqToCallback: true passes the raw request object to validate().
 * This lets us access the original refresh token from the request body,
 * which we need to verify it against the database (check if revoked).
 */
import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { Request } from 'express';

@Injectable()
export class JwtRefreshStrategy extends PassportStrategy(Strategy, 'jwt-refresh') {
  constructor(configService: ConfigService) {
    super({
      // Extract refresh token from the request body
      jwtFromRequest: ExtractJwt.fromBodyField('refreshToken'),

      // Use the REFRESH secret (different from the access token secret)
      secretOrKey: configService.get<string>('JWT_REFRESH_SECRET'),

      // Pass the raw request to validate() so we can access the refresh token
      passReqToCallback: true,

      ignoreExpiration: false,
    });
  }

  /**
   * Validate the refresh token payload.
   *
   * Because passReqToCallback is true, the first argument is the request.
   * We extract the refresh token from the body and include it in the return value
   * so AuthService can verify it against the database.
   */
  validate(req: Request, payload: { sub: string; email: string; role: string }) {
    const refreshToken = req.body.refreshToken;

    return {
      id: payload.sub,
      email: payload.email,
      role: payload.role,
      refreshToken, // Pass the token along for database verification
    };
  }
}
