/**
 * Database Module
 * ================
 * Configures TypeORM to connect to PostgreSQL using environment variables.
 *
 * KEY CONCEPT: TypeOrmModule.forRootAsync()
 * ─────────────────────────────────────────
 * There are two ways to configure TypeORM in NestJS:
 *
 * 1. TypeOrmModule.forRoot(options)       — Static configuration
 * 2. TypeOrmModule.forRootAsync(options)  — Async configuration with DI
 *
 * We use forRootAsync() because we need to inject ConfigService to read
 * environment variables. The 'useFactory' pattern is a factory function
 * that receives injected dependencies and returns the configuration.
 *
 * KEY CONCEPT: synchronize vs migrations
 * ───────────────────────────────────────
 * - synchronize: true  → TypeORM auto-creates/updates tables from entities
 *   ONLY safe in development! In production, it could drop columns/data.
 * - migrations         → Manual SQL scripts that evolve the schema safely
 *   Always use migrations in production for predictable deployments.
 *
 * KEY CONCEPT: Entity Auto-Loading
 * ────────────────────────────────
 * autoLoadEntities: true tells TypeORM to automatically register any entity
 * that's been registered via TypeOrmModule.forFeature([Entity]) in any module.
 * This saves you from having to list every entity in a central config file.
 */

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigService } from '@nestjs/config';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      // useFactory: A function that returns the TypeORM configuration
      // inject: Dependencies to inject into the factory function
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres',
        host: configService.get<string>('DB_HOST'),
        port: configService.get<number>('DB_PORT'),
        username: configService.get<string>('DB_USERNAME'),
        password: configService.get<string>('DB_PASSWORD'),
        database: configService.get<string>('DB_DATABASE'),

        // Auto-load entities registered with TypeOrmModule.forFeature()
        autoLoadEntities: true,

        // IMPORTANT: Only synchronize in development!
        // In production, use migrations for safe schema changes.
        synchronize: configService.get<string>('NODE_ENV') === 'development',

        // Logging: show SQL queries in development for debugging
        logging: configService.get<string>('NODE_ENV') === 'development',
      }),
    }),
  ],
})
export class DatabaseModule {}
