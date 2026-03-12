/**
 * Notifications Module
 * ======================
 * Combines REST API, WebSocket gateway, and cron jobs for notifications.
 *
 * KEY CONCEPT: ScheduleModule
 * @nestjs/schedule provides cron job support. ScheduleModule.forRoot()
 * must be imported to enable @Cron(), @Interval(), and @Timeout() decorators.
 *
 * KEY CONCEPT: Multiple Delivery Channels
 * This module demonstrates a common pattern: combining multiple delivery
 * mechanisms (REST API for pull, WebSocket for push, Cron for scheduled)
 * within a single module.
 */
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ScheduleModule } from '@nestjs/schedule';
import { JwtModule } from '@nestjs/jwt';
import { Notification } from './entities/notification.entity';
import { Task } from '../tasks/entities/task.entity';
import { NotificationsService } from './notifications.service';
import { NotificationsController } from './notifications.controller';
import { NotificationsGateway } from './notifications.gateway';
import { NotificationsCron } from './notifications.cron';

@Module({
  imports: [
    // Register entities for repository injection
    TypeOrmModule.forFeature([Notification, Task]),

    // Enable cron job decorators (@Cron, @Interval, @Timeout)
    ScheduleModule.forRoot(),

    // JwtModule for WebSocket authentication in the gateway
    JwtModule.register({}),
  ],
  controllers: [NotificationsController],
  providers: [NotificationsService, NotificationsGateway, NotificationsCron],
  exports: [NotificationsService],
})
export class NotificationsModule {}
