/**
 * Notifications Cron Service
 * ============================
 * Scheduled tasks for notification generation.
 *
 * KEY CONCEPT: @nestjs/schedule — Cron Jobs
 * ──────────────────────────────────────────
 * @nestjs/schedule provides decorators for scheduling tasks:
 *
 * @Cron(expression)        — Run at specific times (cron syntax)
 * @Interval(milliseconds)  — Run every N milliseconds
 * @Timeout(milliseconds)   — Run once after N milliseconds
 *
 * Cron Expression Format: second minute hour day month day-of-week
 * Examples:
 *   '0 * * * * *'    — Every minute
 *   '0 0 * * * *'    — Every hour
 *   '0 0 9 * * 1-5'  — 9 AM on weekdays
 *
 * CronExpression enum provides common presets:
 *   CronExpression.EVERY_HOUR
 *   CronExpression.EVERY_DAY_AT_MIDNIGHT
 *   CronExpression.EVERY_WEEK
 *
 * The ScheduleModule must be imported in the module for these to work.
 */
import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThan, Not, IsNull } from 'typeorm';
import { Task } from '../tasks/entities/task.entity';
import { NotificationsService } from './notifications.service';
import { NotificationType } from './notification-type.enum';
import { TaskStatus } from '../common/enums/task-status.enum';

@Injectable()
export class NotificationsCron {
  private readonly logger = new Logger(NotificationsCron.name);

  constructor(
    @InjectRepository(Task)
    private readonly tasksRepository: Repository<Task>,
    private readonly notificationsService: NotificationsService,
  ) {}

  /**
   * Check for tasks due within the next 24 hours.
   * Runs every hour to notify assignees about upcoming deadlines.
   *
   * @Cron(CronExpression.EVERY_HOUR) runs this method at minute 0 of every hour.
   */
  @Cron(CronExpression.EVERY_HOUR)
  async checkDueSoonTasks() {
    this.logger.log('Checking for tasks due within 24 hours...');

    const now = new Date();
    const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);

    // Find tasks that:
    // 1. Have a due date within the next 24 hours
    // 2. Are not completed or cancelled
    // 3. Have an assignee
    const dueSoonTasks = await this.tasksRepository.find({
      where: {
        dueDate: LessThan(tomorrow),
        status: TaskStatus.TODO, // Only notify for unfinished tasks
        assigneeId: Not(IsNull()), // Has an assignee (not null)
      },
      relations: ['assignee'],
    });

    for (const task of dueSoonTasks) {
      if (task.assigneeId) {
        await this.notificationsService.create({
          type: NotificationType.TASK_DUE_SOON,
          message: `Task "${task.title}" is due soon (${task.dueDate.toLocaleDateString()})`,
          userId: task.assigneeId,
          taskId: task.id,
        });
      }
    }

    if (dueSoonTasks.length > 0) {
      this.logger.log(`Sent ${dueSoonTasks.length} due-soon notifications`);
    }
  }
}
