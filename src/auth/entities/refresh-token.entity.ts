/**
 * Refresh Token Entity
 * =====================
 * Stores refresh tokens in the database for secure token rotation.
 *
 * KEY CONCEPT: Refresh Token Rotation
 * ─────────────────────────────────────
 * JWT access tokens are short-lived (15min) for security. When they expire,
 * the client uses a refresh token to get a new access token without re-logging in.
 *
 * Token Rotation: Each time a refresh token is used, it's revoked and a NEW
 * refresh token is issued. This limits the damage if a refresh token is stolen:
 * - Attacker uses stolen token → gets new pair, original user's token is revoked
 * - Original user tries to refresh → fails (token was already used)
 * - This signals a potential breach, and all tokens for that user can be revoked
 *
 * WHY store in the database?
 * Unlike access tokens (stateless JWTs validated by signature), refresh tokens
 * need to be revocable. Storing them in the DB lets us:
 * - Revoke specific tokens (logout from one device)
 * - Revoke ALL tokens for a user (password change, security breach)
 * - Track active sessions
 */
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';

@Entity('refresh_tokens')
export class RefreshToken {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  /** The hashed refresh token value */
  @Column()
  token: string;

  /** Foreign key to the user who owns this token */
  @Column({ name: 'user_id' })
  userId: string;

  /**
   * ManyToOne relation: Many refresh tokens belong to one user.
   * A user can have multiple active sessions (different devices).
   *
   * eager: false — Don't auto-load the user when querying tokens
   * onDelete: 'CASCADE' — Delete all tokens when the user is deleted
   */
  @ManyToOne(() => User, { eager: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  /** When this token expires (e.g., 7 days from creation) */
  @Column({ name: 'expires_at' })
  expiresAt: Date;

  /** Whether this token has been revoked (used or logged out) */
  @Column({ name: 'is_revoked', default: false })
  isRevoked: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
