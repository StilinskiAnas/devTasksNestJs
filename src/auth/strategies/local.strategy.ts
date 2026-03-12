/**
 * Local Strategy (Passport.js)
 * ==============================
 * Validates email and password from the request body during login.
 *
 * KEY CONCEPT: Local Strategy
 * The "local" strategy is the simplest Passport strategy — it validates
 * credentials (username/password) directly against your database.
 *
 * How the local auth flow works:
 * 1. Client sends POST /auth/login with { email, password } in the body
 * 2. LocalAuthGuard triggers this strategy
 * 3. The strategy extracts email and password from the request body
 * 4. validate() checks the credentials against the database
 * 5. If valid, the user object is attached to request.user
 * 6. If invalid, a 401 Unauthorized error is thrown
 *
 * By default, LocalStrategy expects fields named 'username' and 'password'.
 * We override 'usernameField' to use 'email' instead.
 */
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy } from 'passport-local';
import { AuthService } from '../auth.service';
import { User } from '../../users/entities/user.entity';

@Injectable()
export class LocalStrategy extends PassportStrategy(Strategy, 'local') {
  constructor(private readonly authService: AuthService) {
    super({
      // Override the default field name from 'username' to 'email'
      usernameField: 'email',
    });
  }

  /**
   * Validate the user's credentials.
   * Called automatically by Passport when LocalAuthGuard is used.
   *
   * @param email - Extracted from the request body
   * @param password - Extracted from the request body
   * @returns The validated user (attached to request.user)
   */
  async validate(email: string, password: string): Promise<User> {
    // AuthService.validateUser() checks the email exists and password matches
    const user = await this.authService.validateUser(email, password);

    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }

    return user;
  }
}
