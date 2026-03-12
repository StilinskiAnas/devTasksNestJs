/**
 * Pagination Query DTO
 * =====================
 * Reusable DTO for paginated list endpoints.
 *
 * KEY CONCEPT: DTOs (Data Transfer Objects)
 * DTOs define the shape of data for a specific operation.
 * Combined with class-validator decorators, they provide:
 * - Type safety at compile time
 * - Runtime validation via ValidationPipe
 * - Auto-generated Swagger documentation
 *
 * KEY CONCEPT: class-validator Decorators
 * @IsOptional() — field is not required
 * @IsInt()      — must be an integer
 * @Min(1)       — minimum value of 1
 * @Max(100)     — maximum value of 100
 * @Type()       — transforms string query params to numbers
 */
import { IsOptional, IsInt, Min, Max } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Page number (1-based)', default: 1, minimum: 1 })
  @IsOptional()
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({ description: 'Items per page', default: 10, minimum: 1, maximum: 100 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 10;
}
