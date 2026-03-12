/**
 * Update User DTO
 * =================
 * DTO for updating user data. Uses PartialType to make all fields optional.
 *
 * KEY CONCEPT: PartialType, PickType, OmitType, IntersectionType
 * @nestjs/swagger provides mapped types that transform existing DTOs:
 *
 * - PartialType(CreateDto)              — All fields become optional
 * - PickType(CreateDto, ['email'])      — Only include specified fields
 * - OmitType(CreateDto, ['password'])   — Exclude specified fields
 * - IntersectionType(DtoA, DtoB)        — Combine two DTOs
 *
 * These are incredibly useful for avoiding code duplication.
 * PartialType preserves all validation decorators but makes them optional.
 *
 * IMPORTANT: Import from @nestjs/swagger (not @nestjs/mapped-types)
 * when using Swagger, so the generated API docs reflect the partial nature.
 */
import { PartialType, OmitType } from '@nestjs/swagger';
import { CreateUserDto } from './create-user.dto';

// OmitType removes 'password' — password changes should use a dedicated endpoint
// PartialType makes all remaining fields optional
export class UpdateUserDto extends PartialType(OmitType(CreateUserDto, ['password'] as const)) {}
