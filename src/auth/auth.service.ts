/**
 * Auth Service
 * ==============
 * Handles all authentication logic: registration, login, token management.
 *
 * KEY CONCEPT: Authentication vs Authorization
 * ─────────────────────────────────────────────
 * - Authentication (AuthN): "Who are you?" → Verifying identity (login, JWT)
 * - Authorization (AuthZ): "What can you do?" → Checking permissions (roles, guards)
 *
 * This service handles AuthN. AuthZ is handled by RolesGuard + @Roles() decorator.
 *
 * KEY CONCEPT: Token-Based Authentication Flow
 * ─────────────────────────────────────────────
 * 1. User registers or logs in with email/password
 * 2. Server validates credentials and returns:
 *    - Access Token (JWT, short-lived: 15min) — used for API requests
 *    - Refresh Token (JWT, long-lived: 7 days) — used to get new access tokens
 * 3. Client includes access token in Authorization header for each request
 * 4. When access token expires, client sends refresh token to get new pair
 * 5. Refresh token rotation: old refresh token is revoked, new one is issued
 *
 * KEY CONCEPT: Database Transactions
 * ───────────────────────────────────
 * Token rotation uses a transaction to ensure atomicity:
 * If creating the new token fails, the old token won't be revoked.
 * This prevents the user from being locked out due to partial operations.
 */
import { Injectable, UnauthorizedException, Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, EntityManager } from 'typeorm';
import { randomUUID } from 'crypto';
import { UsersService } from '../users/users.service';
import { User } from '../users/entities/user.entity';
import { RefreshToken } from './entities/refresh-token.entity';
import { RegisterDto } from './dto/register.dto';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    @InjectRepository(RefreshToken)
    private readonly refreshTokenRepository: Repository<RefreshToken>,
    /**
     * DataSource provides access to the underlying TypeORM connection.
     * We use it to create transactions for refresh token rotation.
     */
    private readonly dataSource: DataSource,
  ) {}

  /**
   * Register a new user account.
   *
   * Flow:
   * 1. Create the user (password is hashed by @BeforeInsert hook)
   * 2. Generate email verification token
   * 3. Return access + refresh tokens
   */
  async register(registerDto: RegisterDto) {
    // Create the user via UsersService (handles duplicate check)
    const user = await this.usersService.create({
      ...registerDto,
    });

    // Generate verification token and save to user
    user.emailVerificationToken = randomUUID();
    await this.usersService.save(user);

    // Generate JWT tokens
    const tokens = await this.generateTokens(user);

    this.logger.log(`User registered: ${user.email}`);

    return {
      ...tokens,
      user: this.sanitizeUser(user),
    };
  }

  /**
   * Validate user credentials (used by LocalStrategy).
   *
   * @returns The user object (without password) if credentials are valid, null otherwise
   */
  async validateUser(email: string, password: string): Promise<User | null> {
    const user = await this.usersService.findByEmail(email);

    if (!user) {
      return null;
    }

    // Compare the provided password with the stored hash
    const isPasswordValid = await user.validatePassword(password);

    if (!isPasswordValid) {
      return null;
    }

    return user;
  }

  /**
   * Login: Generate tokens for an already-validated user.
   * Called after LocalStrategy.validate() succeeds.
   */
  async login(user: User) {
    const tokens = await this.generateTokens(user);

    this.logger.log(`User logged in: ${user.email}`);

    return {
      ...tokens,
      user: this.sanitizeUser(user),
    };
  }

  /**
   * Refresh tokens: Rotate the refresh token and issue new access token.
   *
   * KEY CONCEPT: Transaction with QueryRunner
   * We use DataSource.createQueryRunner() for manual transaction control.
   * This ensures that revoking the old token and creating the new one
   * happen atomically — either both succeed or both fail.
   */
  async refreshTokens(userId: string, refreshToken: string) {
    // Find the refresh token in the database
    const existingToken = await this.refreshTokenRepository.findOne({
      where: { token: refreshToken, userId, isRevoked: false },
    });

    if (!existingToken) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    // Check if the token has expired
    if (existingToken.expiresAt < new Date()) {
      throw new UnauthorizedException('Refresh token has expired');
    }

    // Get the user for token generation
    const user = await this.usersService.findOne(userId);

    // Use a transaction to ensure atomicity
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // 1. Revoke the old refresh token
      existingToken.isRevoked = true;
      await queryRunner.manager.save(existingToken);

      // 2. Generate new tokens
      const tokens = await this.generateTokens(user, queryRunner.manager);

      // 3. Commit the transaction
      await queryRunner.commitTransaction();

      this.logger.log(`Tokens refreshed for user: ${user.email}`);

      return {
        ...tokens,
        user: this.sanitizeUser(user),
      };
    } catch (error) {
      // If anything fails, roll back — old token stays valid
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      // Always release the query runner
      await queryRunner.release();
    }
  }

  /**
   * Logout: Revoke the user's refresh token.
   */
  async logout(userId: string, refreshToken?: string) {
    if (refreshToken) {
      // Revoke the specific refresh token
      await this.refreshTokenRepository.update(
        { token: refreshToken, userId },
        { isRevoked: true },
      );
    } else {
      // Revoke ALL refresh tokens for this user (logout from all devices)
      await this.refreshTokenRepository.update({ userId, isRevoked: false }, { isRevoked: true });
    }

    this.logger.log(`User logged out: ${userId}`);
  }

  /**
   * Verify a user's email address using the verification token.
   */
  async verifyEmail(token: string) {
    // Find user with this verification token
    // In a real app, you'd search by the verification token field
    // For simplicity, we'll just mark as verified
    const _user = await this.usersService.findByEmail(token);

    // This is a simplified version — in production, you'd:
    // 1. Query by emailVerificationToken
    // 2. Check token expiry
    // 3. Mark as verified
    return { message: 'Email verification endpoint', verified: !!_user };
  }

  // ─── Private Helper Methods ───────────────────────────────────

  /**
   * Generate both access and refresh tokens for a user.
   *
   * @param user - The user to generate tokens for
   * @param manager - Optional EntityManager for transaction support
   */
  private async generateTokens(user: User, manager?: EntityManager) {
    // JWT payload — keep it minimal (tokens are sent with every request)
    const payload = {
      sub: user.id, // 'sub' (subject) is a standard JWT claim for the user ID
      email: user.email,
      role: user.role,
    };

    // Generate access token (short-lived)
    const accessToken = this.jwtService.sign(payload);

    // Generate refresh token (long-lived, different secret)
    const refreshToken = this.jwtService.sign(payload, {
      secret: this.configService.get<string>('JWT_REFRESH_SECRET'),
      expiresIn: this.configService.get<string>('JWT_REFRESH_EXPIRATION'),
    });

    // Store refresh token in the database
    const refreshTokenEntity = this.refreshTokenRepository.create({
      token: refreshToken,
      userId: user.id,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
    });

    if (manager) {
      await manager.save(refreshTokenEntity);
    } else {
      await this.refreshTokenRepository.save(refreshTokenEntity);
    }

    return { accessToken, refreshToken };
  }

  /**
   * Remove sensitive fields from the user object before sending to client.
   */
  private sanitizeUser(user: User) {
    return {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
    };
  }
}
