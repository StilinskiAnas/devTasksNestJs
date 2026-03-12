/**
 * Tag Entity
 * ============
 * Tags for categorizing tasks (e.g., "urgent", "frontend", "backend").
 *
 * KEY CONCEPT: ManyToMany Relationship
 * Tags and Tasks have a many-to-many relationship:
 * - A task can have multiple tags
 * - A tag can be on multiple tasks
 *
 * ManyToMany relationships require a JOIN TABLE in the database.
 * The @JoinTable() decorator (on the Task side) creates this table.
 * Here we only define the inverse side with @ManyToMany(() => Task).
 */
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('tags')
export class Tag {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  name: string;

  @Column({ nullable: true })
  color: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  // Inverse side of ManyToMany -- defined on Task entity with @JoinTable
}
