/**
 * Task Entity
 * =============
 * The central entity of the application -- represents a task/ticket.
 *
 * KEY CONCEPT: Complex Entity Relationships
 * ------------------------------------------
 * This entity demonstrates ALL major TypeORM relationship types:
 *
 * 1. @ManyToOne -- Many tasks -> one user (creator/assignee)
 *    Creates a foreign key column in the tasks table.
 *    The 'many' side always owns the relationship (has the FK).
 *
 * 2. @ManyToOne -- Many tasks -> one category
 *    A task belongs to one category.
 *
 * 3. @ManyToMany -- Many tasks <-> many tags
 *    @JoinTable() on THIS side creates the join/pivot table 'task_tags'.
 *    Only ONE side of a ManyToMany should have @JoinTable.
 *
 * 4. @OneToMany -- One task -> many comments
 *    Inverse side -- no column created here. FK is on Comment entity.
 *
 * KEY CONCEPT: Soft Delete with @DeleteDateColumn
 * When softRemove() is called, TypeORM sets the deletedAt timestamp
 * instead of removing the row. Regular find queries automatically
 * exclude soft-deleted records.
 */
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  ManyToOne,
  ManyToMany,
  JoinTable,
  JoinColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { Category } from '../../categories/entities/category.entity';
import { Tag } from '../../tags/entities/tag.entity';
import { TaskStatus } from '../../common/enums/task-status.enum';
import { TaskPriority } from '../../common/enums/task-priority.enum';

@Entity('tasks')
export class Task {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  title: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({
    type: 'enum',
    enum: TaskStatus,
    default: TaskStatus.TODO,
  })
  status: TaskStatus;

  @Column({
    type: 'enum',
    enum: TaskPriority,
    default: TaskPriority.MEDIUM,
  })
  priority: TaskPriority;

  @Column({ name: 'due_date', type: 'timestamp', nullable: true })
  dueDate: Date;

  // -- Relationships ---------------------------------------------

  /**
   * Creator: The user who created this task.
   * @ManyToOne creates a 'creator_id' foreign key column.
   * eager: true means the creator is automatically loaded with the task.
   */
  @Column({ name: 'creator_id' })
  creatorId: string;

  @ManyToOne(() => User, { eager: true, onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'creator_id' })
  creator: User;

  /**
   * Assignee: The user assigned to work on this task.
   * nullable: true because a task might not be assigned to anyone yet.
   */
  @Column({ name: 'assignee_id', nullable: true })
  assigneeId: string;

  @ManyToOne(() => User, { eager: true, onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'assignee_id' })
  assignee: User;

  /**
   * Category: The category this task belongs to.
   */
  @Column({ name: 'category_id', nullable: true })
  categoryId: string;

  @ManyToOne(() => Category, { eager: true, onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'category_id' })
  category: Category;

  /**
   * Tags: Many-to-many relationship with Tag entity.
   * @JoinTable() creates the 'task_tags' pivot table with two columns:
   * - task_id (FK to tasks table)
   * - tag_id (FK to tags table)
   *
   * Only ONE side should have @JoinTable -- this is the "owning" side.
   */
  @ManyToMany(() => Tag, { eager: true })
  @JoinTable({
    name: 'task_tags', // Name of the pivot/join table
    joinColumn: { name: 'task_id', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'tag_id', referencedColumnName: 'id' },
  })
  tags: Tag[];

  // Comments will be defined as @OneToMany in Phase 6

  // -- Timestamps ------------------------------------------------

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @DeleteDateColumn({ name: 'deleted_at' })
  deletedAt: Date;
}
