/**
 * JWT Auth Guard
 * ================
 * Protects routes by requiring a valid JWT access token.
 * This guard is registered as APP_GUARD (global), so ALL routes
 * require authentication by default.
 *
 * KEY CONCEPT: Global Guards via APP_GUARD
 * ─────────────────────────────────────────
 * Instead of adding @UseGuards(JwtAuthGuard) to every controller,
 * we register it globally using the APP_GUARD injection token.
 * This follows the "secure by default" principle:
 * - Every route requires a JWT token
 * - Public routes explicitly opt out using @Public()
 *
 * KEY CONCEPT: Extending AuthGuard
 * AuthGuard('jwt') triggers the JwtStrategy to validate the token.
 * By extending it, we can add custom logic before/after Passport runs.
 *
 * Here we check for the @Public() decorator's metadata. If found,
 * we skip JWT validation and allow the request through.
 *
 * KEY CONCEPT: Reflector
 * The Reflector class reads metadata set by decorators like @SetMetadata().
 * getAllAndOverride() checks both the route handler AND the controller class,
 * with the handler taking priority.
 */
import { Injectable, ExecutionContext } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Reflector } from '@nestjs/core';
import { IS_PUBLIC_KEY } from '../../common/decorators/public.decorator';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  constructor(private reflector: Reflector) {
    super();
  }

  /**
   * Determine if the route should be guarded.
   *
   * Flow:
   * 1. Check if @Public() is present → if yes, skip auth
   * 2. If not public, delegate to Passport's AuthGuard → validate JWT
   */
  canActivate(context: ExecutionContext) {
    // Check if the route or controller has the @Public() decorator
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(), // Check the route handler method first
      context.getClass(), // Then check the controller class
    ]);

    // If the route is marked as public, skip JWT validation
    if (isPublic) {
      return true;
    }

    // Otherwise, delegate to Passport's JWT validation
    // This calls JwtStrategy.validate() if the token is valid
    return super.canActivate(context);
  }
}
