/**
 * Activity Log Module
 * =====================
 * Registers the activity logging interceptor and provides the service.
 *
 * KEY CONCEPT: APP_INTERCEPTOR for Global Interceptors
 * By registering ActivityLogInterceptor as APP_INTERCEPTOR, it runs
 * on every route. But it only actually logs when @LogActivity() is present.
 */
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { ActivityLog } from './entities/activity-log.entity';
import { ActivityLogService } from './activity-log.service';
import { ActivityLogController } from './activity-log.controller';
import { ActivityLogInterceptor } from './activity-log.interceptor';

@Module({
  imports: [TypeOrmModule.forFeature([ActivityLog])],
  controllers: [ActivityLogController],
  providers: [
    ActivityLogService,
    // Register as global interceptor — runs on all routes
    // but only logs when @LogActivity() decorator is present
    {
      provide: APP_INTERCEPTOR,
      useClass: ActivityLogInterceptor,
    },
  ],
  exports: [ActivityLogService],
})
export class ActivityLogModule {}
