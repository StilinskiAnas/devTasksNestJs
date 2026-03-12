/**
 * Category Entity
 * =================
 * Represents a task category (e.g., "Bug", "Feature", "Documentation").
 *
 * KEY CONCEPT: OneToMany Relationship
 * A category can have many tasks, but each task belongs to one category.
 * The @OneToMany side doesn't create a database column -- it just defines
 * the TypeScript relationship for eager/lazy loading.
 */
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('categories')
export class Category {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  name: string;

  @Column({ nullable: true })
  description: string;

  @Column({ nullable: true })
  color: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  // Relationship defined here, actual FK is on the Task entity
  // We'll reference Task once it's created
}
