/**
 * User Role Enumeration
 * ======================
 * Defines the authorization levels in the application.
 * Used by the @Roles() decorator and RolesGuard to control access.
 *
 * RBAC (Role-Based Access Control) is a common authorization pattern:
 * - ADMIN: Full access to all resources
 * - MANAGER: Can manage tasks and view reports
 * - USER: Standard access, can manage own tasks
 */
export enum UserRole {
  ADMIN = 'admin',
  MANAGER = 'manager',
  USER = 'user',
}
