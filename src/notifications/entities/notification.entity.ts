/**
 * Notification Entity
 * =====================
 * Represents a notification sent to a user about task events.
 *
 * Notifications are created by:
 * 1. Service methods (task assignment, comment added)
 * 2. Cron jobs (due date approaching)
 *
 * They are delivered via:
 * 1. Database storage (persistent, queryable)
 * 2. WebSocket push (real-time, instant)
 */
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { Task } from '../../tasks/entities/task.entity';
import { NotificationType } from '../notification-type.enum';

@Entity('notifications')
export class Notification {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({
    type: 'enum',
    enum: NotificationType,
  })
  type: NotificationType;

  @Column()
  message: string;

  @Column({ name: 'is_read', default: false })
  isRead: boolean;

  // ── Relations ─────────────────────────────────────────────

  @Column({ name: 'user_id' })
  userId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ name: 'task_id', nullable: true })
  taskId: string;

  @ManyToOne(() => Task, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'task_id' })
  task: Task;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
