/**
 * Filter Tasks DTO
 * ===================
 * Extends PaginationQueryDto with task-specific filter parameters.
 *
 * KEY CONCEPT: Query Parameter Validation
 * All query params come as strings from the URL. The ValidationPipe
 * with enableImplicitConversion transforms them to the correct types:
 * - "1" -> 1 (number)
 * - "true" -> true (boolean)
 * - Enum strings are validated against allowed values
 *
 * This DTO powers the complex GET /tasks endpoint with filtering,
 * searching, sorting, and pagination all in one query.
 *
 * Example: GET /tasks?status=todo&priority=high&search=auth&page=1&limit=10&sortBy=dueDate&sortOrder=ASC
 */
import { IsOptional, IsEnum, IsUUID, IsString, IsDateString, IsArray, IsIn } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { TaskStatus } from '../../common/enums/task-status.enum';
import { TaskPriority } from '../../common/enums/task-priority.enum';
import { Transform } from 'class-transformer';

export class FilterTasksDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Filter by status', enum: TaskStatus })
  @IsOptional()
  @IsEnum(TaskStatus)
  status?: TaskStatus;

  @ApiPropertyOptional({ description: 'Filter by priority', enum: TaskPriority })
  @IsOptional()
  @IsEnum(TaskPriority)
  priority?: TaskPriority;

  @ApiPropertyOptional({ description: 'Filter by assignee ID' })
  @IsOptional()
  @IsUUID()
  assigneeId?: string;

  @ApiPropertyOptional({ description: 'Filter by category ID' })
  @IsOptional()
  @IsUUID()
  categoryId?: string;

  @ApiPropertyOptional({ description: 'Search in title and description' })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ description: 'Filter tasks due after this date (ISO 8601)' })
  @IsOptional()
  @IsDateString()
  dueDateFrom?: string;

  @ApiPropertyOptional({ description: 'Filter tasks due before this date (ISO 8601)' })
  @IsOptional()
  @IsDateString()
  dueDateTo?: string;

  @ApiPropertyOptional({
    description: 'Sort by field',
    enum: ['createdAt', 'updatedAt', 'dueDate', 'priority', 'status', 'title'],
    default: 'createdAt',
  })
  @IsOptional()
  @IsIn(['createdAt', 'updatedAt', 'dueDate', 'priority', 'status', 'title'])
  sortBy?: string = 'createdAt';

  @ApiPropertyOptional({
    description: 'Sort order',
    enum: ['ASC', 'DESC'],
    default: 'DESC',
  })
  @IsOptional()
  @IsIn(['ASC', 'DESC'])
  sortOrder?: 'ASC' | 'DESC' = 'DESC';

  @ApiPropertyOptional({
    description: 'Filter by tag IDs (comma-separated)',
    type: [String],
  })
  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  @Transform(({ value }) => (typeof value === 'string' ? value.split(',') : value))
  tagIds?: string[];
}
