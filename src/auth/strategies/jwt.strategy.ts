/**
 * JWT Strategy (Passport.js)
 * ============================
 * Validates JWT access tokens from the Authorization header.
 *
 * KEY CONCEPT: Passport Strategies in NestJS
 * ───────────────────────────────────────────
 * Passport.js is the most popular Node.js authentication library.
 * NestJS wraps it with @nestjs/passport for seamless integration.
 *
 * A "strategy" defines HOW to authenticate:
 * - JwtStrategy: Validates JWT tokens from headers
 * - LocalStrategy: Validates username/password from request body
 * - GoogleStrategy: OAuth with Google (not used here)
 *
 * How the JWT flow works:
 * 1. Client sends request with header: Authorization: Bearer <token>
 * 2. PassportModule intercepts the request
 * 3. JwtStrategy extracts and verifies the token
 * 4. If valid, validate() is called with the decoded payload
 * 5. The return value of validate() is attached to request.user
 * 6. If invalid, a 401 Unauthorized error is thrown
 *
 * PassportStrategy(Strategy, 'jwt'):
 * - Strategy: The passport-jwt Strategy class
 * - 'jwt': The name of this strategy (used in AuthGuard('jwt'))
 */
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { UsersService } from '../../users/users.service';
import { ActiveUser } from '../../common/interfaces/active-user.interface';

/** Shape of the JWT payload we create during login */
interface JwtPayload {
  sub: string; // Subject (user ID) — standard JWT claim
  email: string;
  role: string;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(
    configService: ConfigService,
    private readonly usersService: UsersService,
  ) {
    // Call the parent constructor with strategy options
    super({
      // Where to find the JWT token in the request
      // fromAuthHeaderAsBearerToken() extracts from "Authorization: Bearer <token>"
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),

      // Don't accept expired tokens — Passport will throw 401 automatically
      ignoreExpiration: false,

      // The secret key used to verify the token signature
      // Must match the secret used when signing tokens in AuthService
      secretOrKey: configService.get<string>('JWT_SECRET'),
    });
  }

  /**
   * Validate callback — called after the JWT is verified.
   *
   * The decoded JWT payload is passed as the argument.
   * Whatever this method returns is attached to request.user.
   *
   * This is where you can:
   * - Check if the user still exists in the database
   * - Check if the user's account is active
   * - Transform the payload into a simpler shape
   *
   * We return an ActiveUser object that's used throughout the request lifecycle.
   */
  async validate(payload: JwtPayload): Promise<ActiveUser> {
    // Optionally verify the user still exists (adds a DB query per request)
    // For performance, you might skip this and only check on sensitive operations
    const user = await this.usersService.findOne(payload.sub);

    if (!user) {
      throw new UnauthorizedException('User no longer exists');
    }

    // Return the user info to be attached to request.user
    return {
      id: payload.sub,
      email: payload.email,
      role: user.role,
    };
  }
}
