/**
 * @CurrentUser() Parameter Decorator
 * ====================================
 * Extracts the authenticated user from the request object.
 *
 * KEY CONCEPT: Custom Parameter Decorators
 * NestJS allows creating custom decorators using createParamDecorator().
 * The ExecutionContext provides access to the underlying HTTP request.
 *
 * Usage in controllers:
 *   @Get('profile')
 *   getProfile(@CurrentUser() user: ActiveUser) { return user; }
 *
 *   @Get('profile')
 *   getProfile(@CurrentUser('email') email: string) { return email; }
 *
 * The 'data' parameter allows accessing a specific property of the user.
 */
import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { ActiveUser } from '../interfaces/active-user.interface';

export const CurrentUser = createParamDecorator(
  (data: keyof ActiveUser | undefined, ctx: ExecutionContext) => {
    // Switch to HTTP context and get the request object
    const request = ctx.switchToHttp().getRequest();
    // The user is attached to the request by Passport after JWT validation
    const user = request.user as ActiveUser;
    // If a specific property was requested, return just that property
    return data ? user?.[data] : user;
  },
);
