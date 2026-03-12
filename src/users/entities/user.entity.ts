/**
 * User Entity
 * =============
 * Represents a user in the database. This is a TypeORM entity — a class
 * decorated with @Entity() that maps to a database table.
 *
 * KEY CONCEPT: TypeORM Entities
 * ─────────────────────────────
 * An entity is a class that maps to a database table. TypeORM uses
 * decorators to define columns, relationships, and behavior:
 *
 * @Entity()           — Marks the class as a database table
 * @PrimaryGeneratedColumn('uuid') — Auto-generated UUID primary key
 * @Column()           — Regular column (string, number, boolean, etc.)
 * @CreateDateColumn() — Auto-set to current timestamp on INSERT
 * @UpdateDateColumn() — Auto-updated to current timestamp on UPDATE
 * @DeleteDateColumn() — Soft delete: sets timestamp instead of deleting row
 *
 * KEY CONCEPT: Entity Lifecycle Hooks
 * @BeforeInsert()  — Runs before the entity is inserted into the DB
 * @BeforeUpdate()  — Runs before the entity is updated
 * @AfterLoad()     — Runs after the entity is loaded from the DB
 *
 * We use @BeforeInsert to hash the password before saving to the database.
 * This ensures passwords are NEVER stored in plain text.
 *
 * KEY CONCEPT: Soft Deletes
 * Instead of permanently deleting records, soft delete sets a deletedAt
 * timestamp. The record still exists in the DB but is excluded from queries.
 * Benefits: data recovery, audit trails, referential integrity.
 * TypeORM automatically filters soft-deleted records from find queries.
 */
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  BeforeInsert,
} from 'typeorm';
import * as bcrypt from 'bcrypt';
import { UserRole } from '../../common/enums/user-role.enum';
import { Exclude } from 'class-transformer';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  email: string;

  /**
   * Password is excluded from JSON serialization using @Exclude()
   * from class-transformer. This prevents the password hash from
   * ever being sent in API responses.
   *
   * The ClassSerializerInterceptor (or TransformInterceptor) respects
   * these decorators when transforming the response.
   */
  @Column()
  @Exclude()
  password: string;

  @Column({ name: 'first_name' })
  firstName: string;

  @Column({ name: 'last_name' })
  lastName: string;

  /**
   * Role-based access control (RBAC)
   * The 'enum' column type maps to a PostgreSQL ENUM type.
   * TypeORM will create the enum type in the database automatically.
   */
  @Column({
    type: 'enum',
    enum: UserRole,
    default: UserRole.USER,
  })
  role: UserRole;

  @Column({ name: 'is_email_verified', default: false })
  isEmailVerified: boolean;

  @Column({ name: 'email_verification_token', nullable: true })
  @Exclude()
  emailVerificationToken: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  /**
   * Soft delete column — when set, the user is considered "deleted"
   * but the record remains in the database for audit purposes.
   */
  @DeleteDateColumn({ name: 'deleted_at' })
  @Exclude()
  deletedAt: Date;

  // ── Relations ───────────────────────────────────────────────
  // These will be properly connected when Task entity is created in Phase 5.
  // @OneToMany(() => Task, (task) => task.creator)
  // createdTasks: Task[];

  // @OneToMany(() => Task, (task) => task.assignee)
  // assignedTasks: Task[];

  // ── Lifecycle Hooks ─────────────────────────────────────────

  /**
   * Hash the password before inserting into the database.
   * bcrypt.hash() uses a salt rounds parameter (10 is standard).
   * Higher salt rounds = more secure but slower hashing.
   */
  @BeforeInsert()
  async hashPassword() {
    if (this.password) {
      this.password = await bcrypt.hash(this.password, 10);
    }
  }

  /**
   * Compare a plain-text password with the hashed password.
   * Used during authentication (login).
   */
  async validatePassword(password: string): Promise<boolean> {
    return bcrypt.compare(password, this.password);
  }

  /**
   * Custom JSON serialization — strips sensitive fields.
   *
   * When JSON.stringify() (or NestJS response serialization) is called,
   * this method controls which fields are included. This ensures that
   * password, emailVerificationToken, and deletedAt are NEVER sent
   * in API responses — even when the User is nested inside another entity
   * (e.g., task.creator).
   *
   * This is more reliable than @Exclude() from class-transformer,
   * which requires ClassSerializerInterceptor to be active.
   */
  toJSON() {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { password: _pw, emailVerificationToken: _evt, deletedAt: _del, ...safeUser } = this;
    return safeUser;
  }
}
