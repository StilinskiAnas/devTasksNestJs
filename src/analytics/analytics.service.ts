/**
 * Analytics Service
 * ===================
 * Aggregation queries for dashboard and reporting.
 *
 * KEY CONCEPT: QueryBuilder Aggregations
 * ──────────────────────────────────────
 * TypeORM's QueryBuilder supports SQL aggregate functions:
 * - COUNT(), SUM(), AVG(), MIN(), MAX()
 * - GROUP BY for grouping results
 * - date_trunc() for time-series data (PostgreSQL-specific)
 *
 * These queries are read-only and typically used for:
 * - Dashboard widgets (task counts by status, priority)
 * - Reports (completion rates, productivity metrics)
 * - Trend analysis (tasks created/completed over time)
 *
 * KEY CONCEPT: Raw Queries vs QueryBuilder
 * For complex aggregations, you have two options:
 * 1. QueryBuilder — Type-safe, composable, but limited for complex SQL
 * 2. Raw SQL — Full SQL power, but no type safety
 *
 * We use QueryBuilder where possible, falling back to raw SQL for
 * PostgreSQL-specific functions like date_trunc().
 */
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Task } from '../tasks/entities/task.entity';
import { TaskStatus } from '../common/enums/task-status.enum';

@Injectable()
export class AnalyticsService {
  constructor(
    @InjectRepository(Task)
    private readonly tasksRepository: Repository<Task>,
  ) {}

  /**
   * Get a dashboard overview with task counts.
   */
  async getDashboard() {
    const totalTasks = await this.tasksRepository.count();
    const tasksByStatus = await this.getTasksByStatus();
    const tasksByPriority = await this.getTasksByPriority();
    const completionRate = await this.getCompletionRate();

    return {
      totalTasks,
      tasksByStatus,
      tasksByPriority,
      completionRate,
    };
  }

  /**
   * Count tasks grouped by status.
   *
   * SELECT status, COUNT(*) as count
   * FROM tasks
   * WHERE deleted_at IS NULL
   * GROUP BY status
   */
  async getTasksByStatus() {
    const result = await this.tasksRepository
      .createQueryBuilder('task')
      .select('task.status', 'status')
      .addSelect('COUNT(*)', 'count')
      .groupBy('task.status')
      .getRawMany();

    return result.map((row) => ({
      status: row.status,
      count: parseInt(row.count, 10),
    }));
  }

  /**
   * Count tasks grouped by priority.
   */
  async getTasksByPriority() {
    const result = await this.tasksRepository
      .createQueryBuilder('task')
      .select('task.priority', 'priority')
      .addSelect('COUNT(*)', 'count')
      .groupBy('task.priority')
      .getRawMany();

    return result.map((row) => ({
      priority: row.priority,
      count: parseInt(row.count, 10),
    }));
  }

  /**
   * Count tasks grouped by category.
   */
  async getTasksByCategory() {
    const result = await this.tasksRepository
      .createQueryBuilder('task')
      .leftJoin('task.category', 'category')
      .select('category.name', 'categoryName')
      .addSelect('COUNT(*)', 'count')
      .groupBy('category.name')
      .getRawMany();

    return result.map((row) => ({
      category: row.categoryName || 'Uncategorized',
      count: parseInt(row.count, 10),
    }));
  }

  /**
   * Calculate task completion rate.
   */
  async getCompletionRate() {
    const total = await this.tasksRepository.count();
    if (total === 0) return { total: 0, completed: 0, rate: 0 };

    const completed = await this.tasksRepository.count({
      where: { status: TaskStatus.DONE },
    });

    return {
      total,
      completed,
      rate: Math.round((completed / total) * 100),
    };
  }

  /**
   * Get user productivity metrics.
   * Shows how many tasks each user has completed.
   */
  async getUserProductivity() {
    const result = await this.tasksRepository
      .createQueryBuilder('task')
      .leftJoin('task.assignee', 'assignee')
      .select('assignee.id', 'userId')
      .addSelect('assignee.first_name', 'firstName')
      .addSelect('assignee.last_name', 'lastName')
      .addSelect('COUNT(*)', 'totalTasks')
      .addSelect(`COUNT(CASE WHEN task.status = 'done' THEN 1 END)`, 'completedTasks')
      .where('assignee.id IS NOT NULL')
      .groupBy('assignee.id')
      .addGroupBy('assignee.first_name')
      .addGroupBy('assignee.last_name')
      .getRawMany();

    return result.map((row) => ({
      userId: row.userId,
      name: `${row.firstName} ${row.lastName}`,
      totalTasks: parseInt(row.totalTasks, 10),
      completedTasks: parseInt(row.completedTasks, 10),
      completionRate:
        row.totalTasks > 0 ? Math.round((row.completedTasks / row.totalTasks) * 100) : 0,
    }));
  }

  /**
   * Get task creation trends over time.
   *
   * KEY CONCEPT: date_trunc (PostgreSQL)
   * date_trunc('week', created_at) truncates a timestamp to the start
   * of the week, allowing us to group by week for trend analysis.
   *
   * This is PostgreSQL-specific — other databases have different functions.
   */
  async getTaskTrends(period: 'day' | 'week' | 'month' = 'week') {
    const result = await this.tasksRepository
      .createQueryBuilder('task')
      .select(`date_trunc('${period}', task.created_at)`, 'period')
      .addSelect('COUNT(*)', 'created')
      .addSelect(`COUNT(CASE WHEN task.status = 'done' THEN 1 END)`, 'completed')
      .groupBy(`date_trunc('${period}', task.created_at)`)
      .orderBy(`date_trunc('${period}', task.created_at)`, 'ASC')
      .limit(30) // Last 30 periods
      .getRawMany();

    return result.map((row) => ({
      period: row.period,
      created: parseInt(row.created, 10),
      completed: parseInt(row.completed, 10),
    }));
  }
}
