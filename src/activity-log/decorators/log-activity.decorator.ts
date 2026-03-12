/**
 * @LogActivity() Decorator
 * ==========================
 * Marks a controller method for automatic activity logging.
 *
 * KEY CONCEPT: Custom Metadata Decorators
 * This decorator stores the entity type as metadata on the route handler.
 * The ActivityLogInterceptor reads this metadata to know WHAT entity type
 * to log (e.g., 'task', 'comment', 'category').
 *
 * Usage:
 *   @LogActivity('task')
 *   @Post()
 *   createTask(@Body() dto: CreateTaskDto) { ... }
 */
import { SetMetadata } from '@nestjs/common';

export const LOG_ACTIVITY_KEY = 'logActivity';
export const LogActivity = (entityType: string) => SetMetadata(LOG_ACTIVITY_KEY, entityType);
