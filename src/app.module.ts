/**
 * Root Application Module
 * ========================
 * This is the top-level module that wires together all feature modules.
 *
 * KEY CONCEPT: Modules in NestJS
 * ───────────────────────────────
 * Modules are the fundamental organizational unit in NestJS. Every NestJS app
 * has at least one module — the root module (AppModule). Modules organize the
 * application into cohesive blocks of functionality.
 *
 * The @Module() decorator takes a metadata object with four properties:
 * - imports:     Other modules whose exported providers are needed in this module
 * - controllers: Controllers that belong to this module
 * - providers:   Services/providers that will be instantiated by the NestJS injector
 * - exports:     Providers that should be available in other modules that import this one
 *
 * ARCHITECTURE OVERVIEW
 * ─────────────────────
 * AppModule (this file)
 *   ├── ConfigModule      — Environment variable management (Phase 1)
 *   ├── DatabaseModule     — TypeORM + PostgreSQL connection (Phase 1)
 *   ├── CommonModule       — Shared filters, guards, pipes, interceptors (Phase 2)
 *   ├── MailModule         — Email sending service (Phase 3)
 *   ├── HealthModule       — Application health checks (Phase 3)
 *   ├── UsersModule        — User CRUD operations (Phase 3)
 *   ├── AuthModule         — JWT authentication + authorization (Phase 4)
 *   ├── CategoriesModule   — Task categories (Phase 5)
 *   ├── TagsModule         — Task tags (Phase 5)
 *   ├── TasksModule        — Core task management (Phase 5)
 *   ├── CommentsModule     — Task comments (Phase 6)
 *   ├── ActivityLogModule  — Audit trail (Phase 6)
 *   ├── NotificationsModule— Real-time WebSocket notifications (Phase 7)
 *   └── AnalyticsModule    — Dashboard & reporting (Phase 8)
 *
 * LEARNING ROADMAP
 * ────────────────
 * If you're new to NestJS, read the modules in this order:
 * 1. ConfigModule       → Learn about environment config and validation
 * 2. DatabaseModule     → Learn about TypeORM integration
 * 3. CommonModule       → Learn about pipes, filters, guards, interceptors
 * 4. UsersModule        → Learn about entities, DTOs, services, controllers
 * 5. AuthModule         → Learn about Passport.js, JWT, guards
 * 6. TasksModule        → Learn about complex queries, relations, transactions
 * 7. CommentsModule     → Learn about nested routes and ownership
 * 8. ActivityLogModule  → Learn about interceptor-based logging
 * 9. NotificationsModule→ Learn about WebSockets and cron jobs
 * 10. AnalyticsModule   → Learn about aggregation queries
 */

import { Module } from '@nestjs/common';
import { ConfigModule } from './config/config.module';
import { DatabaseModule } from './database/database.module';
import { CommonModule } from './common/common.module';
import { MailModule } from './mail/mail.module';
import { HealthModule } from './health/health.module';
import { UsersModule } from './users/users.module';
import { AuthModule } from './auth/auth.module';
import { CategoriesModule } from './categories/categories.module';
import { TagsModule } from './tags/tags.module';
import { TasksModule } from './tasks/tasks.module';
import { CommentsModule } from './comments/comments.module';
import { ActivityLogModule } from './activity-log/activity-log.module';
import { NotificationsModule } from './notifications/notifications.module';
import { AnalyticsModule } from './analytics/analytics.module';

@Module({
  imports: [
    // ── Infrastructure Modules ─────────────────────────────────────
    ConfigModule, // Global config with env validation
    DatabaseModule, // TypeORM PostgreSQL connection

    // ── Shared Module ──────────────────────────────────────────────
    CommonModule, // Cross-cutting concerns (filters, guards, etc.)

    // ── Utility Modules ────────────────────────────────────────────
    MailModule, // Email service (Nodemailer)
    HealthModule, // Health check endpoints (@nestjs/terminus)

    // ── Core Feature Modules ───────────────────────────────────────
    UsersModule, // User management
    AuthModule, // Authentication & authorization (registers global JWT guard)

    // ── Task Management Modules ────────────────────────────────────
    CategoriesModule, // Task categories
    TagsModule, // Task tags
    TasksModule, // Core task CRUD + filtering

    // ── Collaboration Modules ──────────────────────────────────────
    CommentsModule, // Task comments

    // ── Observability Modules ──────────────────────────────────────
    ActivityLogModule, // Audit trail / activity log
    NotificationsModule, // Real-time WebSocket notifications + cron

    // ── Reporting Modules ──────────────────────────────────────────
    AnalyticsModule, // Dashboard & analytics
  ],
})
export class AppModule {}
