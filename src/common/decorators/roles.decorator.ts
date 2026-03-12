/**
 * @Roles() Method Decorator
 * ===========================
 * Attaches role metadata to route handlers for the RolesGuard to check.
 *
 * KEY CONCEPT: Metadata and Reflector
 * NestJS uses the Reflector class to read metadata set by decorators.
 * SetMetadata() stores key-value pairs on the route handler.
 * Guards/interceptors can then read this metadata using Reflector.
 *
 * Usage:
 *   @Roles(UserRole.ADMIN, UserRole.MANAGER)
 *   @Get('admin-endpoint')
 *   adminOnly() { ... }
 */
import { SetMetadata } from '@nestjs/common';
import { UserRole } from '../enums/user-role.enum';

export const ROLES_KEY = 'roles';
export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES_KEY, roles);
