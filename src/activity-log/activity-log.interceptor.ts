/**
 * Activity Log Interceptor
 * ==========================
 * Automatically logs POST, PATCH, and DELETE actions.
 *
 * KEY CONCEPT: Interceptor-Based Cross-Cutting Concerns
 * ──────────────────────────────────────────────────────
 * Instead of adding logging code to every service method, we use an
 * interceptor to automatically log actions. This keeps services clean
 * and ensures consistent logging across the entire application.
 *
 * The interceptor:
 * 1. Checks if the route has @LogActivity() metadata
 * 2. Checks if the HTTP method is POST, PATCH, or DELETE
 * 3. After the handler completes, logs the action to the database
 *
 * This runs AFTER the handler, so we can log the result (e.g., the created entity's ID).
 */
import { Injectable, NestInterceptor, ExecutionContext, CallHandler, Logger } from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { Reflector } from '@nestjs/core';
import { LOG_ACTIVITY_KEY } from './decorators/log-activity.decorator';
import { ActivityLogService } from './activity-log.service';

@Injectable()
export class ActivityLogInterceptor implements NestInterceptor {
  private readonly logger = new Logger(ActivityLogInterceptor.name);

  constructor(
    private readonly reflector: Reflector,
    private readonly activityLogService: ActivityLogService,
  ) {}

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    // Check if the route has @LogActivity() metadata
    const entityType = this.reflector.get<string>(LOG_ACTIVITY_KEY, context.getHandler());

    // If no @LogActivity decorator, skip logging
    if (!entityType) {
      return next.handle();
    }

    const request = context.switchToHttp().getRequest();
    const { method, params, user } = request;

    // Only log mutating operations
    const methodToAction: Record<string, string> = {
      POST: 'CREATE',
      PATCH: 'UPDATE',
      PUT: 'UPDATE',
      DELETE: 'DELETE',
    };

    const action = methodToAction[method];
    if (!action) {
      return next.handle();
    }

    // Use tap() to log AFTER the handler completes successfully
    return next.handle().pipe(
      tap(async (responseData) => {
        try {
          // Determine the entity ID from the response or URL params
          const entityId = params.id || responseData?.data?.id || responseData?.id || 'unknown';

          await this.activityLogService.log({
            action,
            entityType,
            entityId,
            userId: user?.id,
            metadata: {
              method,
              path: request.url,
            },
          });
        } catch (error) {
          // Don't let logging failures break the request
          this.logger.error(
            'Failed to log activity',
            error instanceof Error ? error.stack : String(error),
          );
        }
      }),
    );
  }
}
