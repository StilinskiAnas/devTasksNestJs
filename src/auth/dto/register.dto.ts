/**
 * Register DTO
 * ==============
 * Validates registration request data. Reuses CreateUserDto
 * but omits the 'role' field — users can't assign themselves admin role!
 */
import { OmitType } from '@nestjs/swagger';
import { CreateUserDto } from '../../users/dto/create-user.dto';

// OmitType creates a new class with all fields EXCEPT 'role'
// This prevents users from setting their own role during registration
export class RegisterDto extends OmitType(CreateUserDto, ['role'] as const) {}
