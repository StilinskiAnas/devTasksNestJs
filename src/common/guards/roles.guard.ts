/**
 * Roles Guard
 * ============
 * Checks if the authenticated user has the required role(s) for a route.
 *
 * KEY CONCEPT: Guards in NestJS
 * Guards determine whether a request should be handled by the route handler.
 * They implement the CanActivate interface and return true/false.
 *
 * Execution order: Middleware -> Guards -> Interceptors (before) -> Pipe -> Handler -> Interceptors (after)
 *
 * This guard works with the @Roles() decorator:
 *   @Roles(UserRole.ADMIN)
 *   @Get('admin-only')
 *   adminEndpoint() { ... }
 *
 * If no @Roles() decorator is present, the guard allows access (returns true).
 */
import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { UserRole } from '../enums/user-role.enum';
import { ROLES_KEY } from '../decorators/roles.decorator';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    // Read the @Roles() metadata from the route handler AND the controller class
    // getAllAndOverride checks the handler first, then falls back to the class
    const requiredRoles = this.reflector.getAllAndOverride<UserRole[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    // If no @Roles() decorator is present, allow access
    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    // Get the authenticated user from the request (set by JwtAuthGuard/Passport)
    const { user } = context.switchToHttp().getRequest();

    // If no user is attached (e.g., JWT guard hasn't run yet), deny access
    if (!user) {
      return false;
    }

    // Check if the user's role is in the list of required roles
    return requiredRoles.includes(user.role);
  }
}
