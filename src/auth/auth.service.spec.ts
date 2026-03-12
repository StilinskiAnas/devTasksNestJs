/**
 * Auth Service Unit Tests
 * =========================
 * Unit tests for the AuthService, demonstrating NestJS testing patterns.
 *
 * KEY CONCEPT: Unit Testing in NestJS
 * ────────────────────────────────────
 * Unit tests test a single class in isolation by mocking all dependencies.
 * NestJS provides @nestjs/testing with Test.createTestingModule() to create
 * a testing module that mirrors the real module but with mock providers.
 *
 * KEY CONCEPT: Mocking Dependencies
 * In unit tests, we replace real services/repositories with mock objects.
 * This ensures tests are:
 * - Fast (no database or network calls)
 * - Isolated (only testing one class)
 * - Deterministic (no external state)
 *
 * Mock patterns:
 * - jest.fn() creates a mock function
 * - jest.fn().mockResolvedValue(value) mocks an async function
 * - jest.fn().mockRejectedValue(error) mocks a failing async function
 */
import { Test, TestingModule } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
/* eslint-disable @typescript-eslint/no-explicit-any */
import { AuthService } from './auth.service';
import { UsersService } from '../users/users.service';
import { RefreshToken } from './entities/refresh-token.entity';
import { User } from '../users/entities/user.entity';
import { UserRole } from '../common/enums/user-role.enum';

describe('AuthService', () => {
  let service: AuthService;
  let usersService: any;
  let jwtService: any;
  let refreshTokenRepository: any;

  // Mock user for testing
  const mockUser: Partial<User> = {
    id: 'user-uuid-1',
    email: 'test@example.com',
    firstName: 'Test',
    lastName: 'User',
    role: UserRole.USER,
    password: '$2b$10$hashedpassword',
    validatePassword: jest.fn(),
  };

  beforeEach(async () => {
    // Create mock implementations for all dependencies
    usersService = {
      create: jest.fn(),
      findByEmail: jest.fn(),
      findOne: jest.fn(),
      save: jest.fn(),
    };

    jwtService = {
      sign: jest.fn().mockReturnValue('mock-jwt-token'),
      verify: jest.fn(),
    };

    refreshTokenRepository = {
      create: jest.fn().mockReturnValue({ token: 'refresh-token' }),
      save: jest.fn().mockResolvedValue({ token: 'refresh-token' }),
      findOne: jest.fn(),
      update: jest.fn(),
    };

    const mockDataSource = {
      createQueryRunner: jest.fn().mockReturnValue({
        connect: jest.fn(),
        startTransaction: jest.fn(),
        commitTransaction: jest.fn(),
        rollbackTransaction: jest.fn(),
        release: jest.fn(),
        manager: {
          save: jest.fn(),
        },
      }),
    };

    /**
     * Test.createTestingModule() creates a testing module.
     * We provide mock implementations for all dependencies
     * using the same injection tokens as the real module.
     */
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UsersService, useValue: usersService },
        { provide: JwtService, useValue: jwtService },
        { provide: ConfigService, useValue: { get: jest.fn().mockReturnValue('test-value') } },
        { provide: getRepositoryToken(RefreshToken), useValue: refreshTokenRepository },
        { provide: DataSource, useValue: mockDataSource },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  // ── Test Suite: register() ──────────────────────────────────

  describe('register', () => {
    it('should register a new user and return tokens', async () => {
      const registerDto = {
        email: 'new@example.com',
        password: 'Password123',
        firstName: 'New',
        lastName: 'User',
      };

      usersService.create.mockResolvedValue({
        ...mockUser,
        ...registerDto,
      } as User);
      usersService.save.mockResolvedValue({
        ...mockUser,
        ...registerDto,
      } as User);

      const result = await service.register(registerDto);

      expect(result).toHaveProperty('accessToken');
      expect(result).toHaveProperty('refreshToken');
      expect(result).toHaveProperty('user');
      expect(usersService.create).toHaveBeenCalledWith(registerDto);
    });
  });

  // ── Test Suite: validateUser() ──────────────────────────────

  describe('validateUser', () => {
    it('should return user if credentials are valid', async () => {
      usersService.findByEmail.mockResolvedValue(mockUser as User);
      (mockUser.validatePassword as jest.Mock).mockResolvedValue(true);

      const result = await service.validateUser('test@example.com', 'password');

      expect(result).toEqual(mockUser);
    });

    it('should return null if user not found', async () => {
      usersService.findByEmail.mockResolvedValue(null);

      const result = await service.validateUser('nonexistent@example.com', 'password');

      expect(result).toBeNull();
    });

    it('should return null if password is invalid', async () => {
      usersService.findByEmail.mockResolvedValue(mockUser as User);
      (mockUser.validatePassword as jest.Mock).mockResolvedValue(false);

      const result = await service.validateUser('test@example.com', 'wrongpassword');

      expect(result).toBeNull();
    });
  });

  // ── Test Suite: login() ─────────────────────────────────────

  describe('login', () => {
    it('should return tokens and user data', async () => {
      const result = await service.login(mockUser as User);

      expect(result).toHaveProperty('accessToken');
      expect(result).toHaveProperty('refreshToken');
      expect(result.user).toHaveProperty('email', mockUser.email);
      expect(jwtService.sign).toHaveBeenCalled();
    });
  });

  // ── Test Suite: logout() ────────────────────────────────────

  describe('logout', () => {
    it('should revoke the refresh token', async () => {
      await service.logout('user-uuid-1', 'refresh-token');

      expect(refreshTokenRepository.update).toHaveBeenCalledWith(
        { token: 'refresh-token', userId: 'user-uuid-1' },
        { isRevoked: true },
      );
    });

    it('should revoke all tokens when no specific token provided', async () => {
      await service.logout('user-uuid-1');

      expect(refreshTokenRepository.update).toHaveBeenCalledWith(
        { userId: 'user-uuid-1', isRevoked: false },
        { isRevoked: true },
      );
    });
  });
});
