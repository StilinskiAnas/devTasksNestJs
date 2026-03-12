/**
 * Active User Interface
 * Represents the authenticated user data extracted from the JWT payload.
 * This is what @CurrentUser() returns in controllers.
 */
import { UserRole } from '../enums/user-role.enum';

export interface ActiveUser {
  id: string;
  email: string;
  role: UserRole;
}
