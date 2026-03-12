/**
 * Create User DTO
 * =================
 * Defines and validates the data required to create a new user.
 *
 * KEY CONCEPT: class-validator + Swagger Integration
 * class-validator decorators serve double duty:
 * 1. Runtime validation — ValidationPipe checks incoming data
 * 2. Swagger docs — @nestjs/swagger reads these to generate API schemas
 *
 * Common decorators:
 * @IsString()     — Must be a string
 * @IsEmail()      — Must be a valid email format
 * @MinLength(n)   — Minimum string length
 * @MaxLength(n)   — Maximum string length
 * @Matches(regex) — Must match a regular expression
 * @IsEnum(enum)   — Must be a value from the enum
 * @IsOptional()   — Field is not required
 *
 * @ApiProperty() adds Swagger documentation (description, example, etc.)
 */
import {
  IsString,
  IsEmail,
  MinLength,
  MaxLength,
  IsOptional,
  IsEnum,
  Matches,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { UserRole } from '../../common/enums/user-role.enum';

export class CreateUserDto {
  @ApiProperty({
    description: 'User email address',
    example: 'john@example.com',
  })
  @IsEmail({}, { message: 'Please provide a valid email address' })
  email: string;

  @ApiProperty({
    description: 'User password (min 8 chars, must include uppercase, lowercase, and number)',
    example: 'Password123',
    minLength: 8,
  })
  @IsString()
  @MinLength(8, { message: 'Password must be at least 8 characters long' })
  @MaxLength(32)
  @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, {
    message:
      'Password must contain at least one uppercase letter, one lowercase letter, and one number',
  })
  password: string;

  @ApiProperty({
    description: 'User first name',
    example: 'John',
  })
  @IsString()
  @MinLength(1)
  @MaxLength(50)
  firstName: string;

  @ApiProperty({
    description: 'User last name',
    example: 'Doe',
  })
  @IsString()
  @MinLength(1)
  @MaxLength(50)
  lastName: string;

  @ApiPropertyOptional({
    description: 'User role (admin only)',
    enum: UserRole,
    default: UserRole.USER,
  })
  @IsOptional()
  @IsEnum(UserRole)
  role?: UserRole;
}
