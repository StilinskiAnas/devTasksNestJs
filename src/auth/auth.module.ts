/**
 * Auth Module
 * =============
 * Wires together all authentication components:
 * strategies, guards, services, and controllers.
 *
 * KEY CONCEPT: APP_GUARD for Global Authentication
 * ─────────────────────────────────────────────────
 * By registering JwtAuthGuard as APP_GUARD, EVERY route in the entire
 * application requires a valid JWT token by default.
 *
 * Routes that should be public (login, register, health check) use
 * the @Public() decorator to bypass this guard.
 *
 * This is the "secure by default" pattern — you can't accidentally
 * create an unprotected endpoint by forgetting to add a guard.
 *
 * KEY CONCEPT: PassportModule.register()
 * PassportModule is the NestJS wrapper for Passport.js.
 * defaultStrategy: 'jwt' means AuthGuard() without arguments uses JWT.
 *
 * KEY CONCEPT: JwtModule.registerAsync()
 * Like TypeOrmModule, JwtModule uses registerAsync to inject ConfigService
 * for dynamic configuration (reading secrets from environment variables).
 */
import { Module } from '@nestjs/common';
import { PassportModule } from '@nestjs/passport';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { JwtStrategy } from './strategies/jwt.strategy';
import { LocalStrategy } from './strategies/local.strategy';
import { JwtRefreshStrategy } from './strategies/jwt-refresh.strategy';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { RefreshToken } from './entities/refresh-token.entity';
import { UsersModule } from '../users/users.module';

@Module({
  imports: [
    // Import UsersModule to use UsersService for user lookups
    UsersModule,

    // Register Passport with JWT as the default strategy
    PassportModule.register({ defaultStrategy: 'jwt' }),

    // Configure JWT with async factory (needs ConfigService)
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        // The secret key used to SIGN access tokens
        secret: configService.get<string>('JWT_SECRET'),
        signOptions: {
          // Access token expiration (e.g., '15m', '1h')
          expiresIn: configService.get<string>('JWT_EXPIRATION'),
        },
      }),
    }),

    // Register RefreshToken entity for repository injection
    TypeOrmModule.forFeature([RefreshToken]),
  ],
  controllers: [AuthController],
  providers: [
    AuthService,

    // ── Passport Strategies ─────────────────────────────────────
    // These are automatically discovered by Passport when registered as providers
    JwtStrategy,
    LocalStrategy,
    JwtRefreshStrategy,

    // ── Global JWT Guard ────────────────────────────────────────
    // APP_GUARD makes JwtAuthGuard run on EVERY route in the application.
    // Routes use @Public() to opt out of authentication.
    // IMPORTANT: Registration order matters for APP_GUARD!
    // JwtAuthGuard MUST be registered before RolesGuard so that
    // request.user is populated before role checking occurs.
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
    {
      provide: APP_GUARD,
      useClass: RolesGuard,
    },
  ],
  exports: [AuthService],
})
export class AuthModule {}
