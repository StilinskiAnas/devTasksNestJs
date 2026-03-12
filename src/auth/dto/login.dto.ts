/**
 * Login DTO
 * ===========
 * Validates login request data (email + password).
 * Note: This DTO is used for Swagger documentation.
 * The actual validation is done by LocalStrategy/Passport.
 */
import { IsEmail, IsString, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class LoginDto {
  @ApiProperty({
    description: 'User email address',
    example: 'john@example.com',
  })
  @IsEmail()
  email: string;

  @ApiProperty({
    description: 'User password',
    example: 'Password123',
  })
  @IsString()
  @MinLength(8)
  password: string;
}
