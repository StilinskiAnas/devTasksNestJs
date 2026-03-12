/**
 * Activity Log Entity
 * =====================
 * Records user actions for audit trail purposes.
 *
 * KEY CONCEPT: Audit Logging
 * An audit log tracks WHO did WHAT to WHICH entity and WHEN.
 * This is essential for:
 * - Debugging: "When did this task's status change?"
 * - Security: "Who deleted this user?"
 * - Compliance: "Show me all admin actions in the last 30 days"
 *
 * The 'metadata' column uses jsonb to store arbitrary context data
 * (e.g., the old and new values of changed fields).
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

@Entity('activity_logs')
export class ActivityLog {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  /** The action performed: CREATE, UPDATE, DELETE, ASSIGN, etc. */
  @Column()
  action: string;

  /** The type of entity affected: task, comment, category, etc. */
  @Column({ name: 'entity_type' })
  entityType: string;

  /** The ID of the affected entity */
  @Column({ name: 'entity_id' })
  entityId: string;

  /** The user who performed the action */
  @Column({ name: 'user_id', nullable: true })
  userId: string;

  @ManyToOne(() => User, { eager: true, onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'user_id' })
  user: User;

  /**
   * Additional context about the action.
   * Stored as jsonb for flexible, queryable data.
   * Example: { oldStatus: 'todo', newStatus: 'in_progress' }
   */
  @Column({ type: 'jsonb', nullable: true })
  metadata: Record<string, unknown>;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
