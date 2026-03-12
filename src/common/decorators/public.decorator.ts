/**
 * @Public() Method Decorator
 * ============================
 * Marks a route as publicly accessible (no JWT required).
 *
 * Since we register JwtAuthGuard as a global guard (APP_GUARD),
 * ALL routes require authentication by default. The @Public()
 * decorator opts specific routes out of this requirement.
 *
 * The JwtAuthGuard checks for IS_PUBLIC_KEY metadata. If found,
 * it skips JWT validation and allows the request through.
 *
 * Usage:
 *   @Public()
 *   @Get('health')
 *   healthCheck() { return { status: 'ok' }; }
 */
import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
