# DevTasks NestJS API

A production-grade Task Management API built with NestJS. This codebase is **educational** -- every file is thoroughly commented to teach NestJS concepts, patterns, and best practices.

## Tech Stack

- **NestJS** -- Progressive Node.js framework
- **TypeORM** -- ORM for PostgreSQL
- **Passport.js** -- JWT authentication
- **Socket.IO** -- Real-time WebSocket notifications
- **Swagger** -- Auto-generated API documentation
- **@nestjs/schedule** -- Cron jobs
- **@nestjs/terminus** -- Health checks

## Architecture

```
src/
  config/          -- Environment config with Joi validation
  database/        -- TypeORM + PostgreSQL connection
  common/          -- Shared filters, guards, pipes, interceptors, decorators
  mail/            -- Nodemailer email service
  health/          -- Health check endpoints
  users/           -- User CRUD + RBAC
  auth/            -- JWT auth, Passport strategies, refresh tokens
  categories/      -- Task categories
  tags/            -- Task tags (ManyToMany)
  tasks/           -- Core task management (complex QueryBuilder)
  comments/        -- Nested comments under tasks
  activity-log/    -- Interceptor-based audit trail
  notifications/   -- WebSocket + cron notifications
  analytics/       -- Dashboard + reporting aggregations
```

## Quick Start

### Prerequisites

- Node.js 18+
- Docker & Docker Compose (for PostgreSQL)

### Setup

```bash
# 1. Start PostgreSQL
docker-compose up -d

# 2. Install dependencies
npm install

# 3. Create environment file
cp .env.example .env

# 4. Start the app (development mode with hot-reload)
npm run start:dev
```

### Verify

- App: http://localhost:3000
- Swagger UI: http://localhost:3000/api/docs
- Health Check: http://localhost:3000/health
- pgAdmin: http://localhost:5050 (admin@devtasks.com / admin)

## API Endpoints

### Auth
| Method | Path | Description |
|--------|------|-------------|
| POST | /api/auth/register | Register new account |
| POST | /api/auth/login | Login with email/password |
| POST | /api/auth/refresh | Refresh access token |
| POST | /api/auth/logout | Revoke refresh token |

### Tasks
| Method | Path | Description |
|--------|------|-------------|
| POST | /api/tasks | Create task |
| GET | /api/tasks | List tasks (filter, search, paginate) |
| GET | /api/tasks/:id | Get task by ID |
| PATCH | /api/tasks/:id | Update task |
| PATCH | /api/tasks/:id/assign | Assign task |
| DELETE | /api/tasks/:id | Soft-delete task |

### Comments
| Method | Path | Description |
|--------|------|-------------|
| POST | /api/tasks/:taskId/comments | Add comment |
| GET | /api/tasks/:taskId/comments | List comments |
| PATCH | /api/tasks/:taskId/comments/:id | Update comment |
| DELETE | /api/tasks/:taskId/comments/:id | Delete comment |

### Other
- **Users**: GET/PATCH /api/users/me, admin CRUD
- **Categories**: Full CRUD at /api/categories
- **Tags**: Full CRUD at /api/tags
- **Notifications**: GET /api/notifications, PATCH read/read-all
- **Activity Log**: GET /api/activity-log
- **Analytics**: GET /api/analytics/dashboard, by-status, trends
- **Health**: GET /health

## Learning Roadmap

Read the modules in this order to learn NestJS incrementally:

1. **ConfigModule** -- Environment variables, Joi validation
2. **DatabaseModule** -- TypeORM connection, forRootAsync pattern
3. **CommonModule** -- Pipes, filters, guards, interceptors, decorators
4. **UsersModule** -- Entities, DTOs, services, controllers, repositories
5. **AuthModule** -- Passport.js, JWT, global guards, APP_GUARD
6. **TasksModule** -- Complex QueryBuilder, relations, transactions
7. **CommentsModule** -- Nested routes, ownership checks
8. **ActivityLogModule** -- Interceptor-based cross-cutting concerns
9. **NotificationsModule** -- WebSockets, cron jobs, real-time delivery
10. **AnalyticsModule** -- SQL aggregations, GROUP BY, date_trunc

## Key Architectural Decisions

- **Global JWT Guard** -- All routes require auth by default; `@Public()` opts out
- **Soft Deletes** -- User, Task, Comment use `@DeleteDateColumn`
- **Refresh Token Rotation** -- New token + old revoked in single transaction
- **Response Envelope** -- `TransformInterceptor` wraps all responses in `{ data, statusCode, timestamp }`
- **Pagination** -- Reusable `PaginationQueryDto` + `PaginatedResponse<T>`

## Testing

```bash
# Unit tests
npm run test

# E2E tests (requires running database)
npm run test:e2e

# Test coverage
npm run test:cov
```

## Scripts

```bash
npm run start:dev      # Development with hot-reload
npm run start:prod     # Production mode
npm run build          # Compile TypeScript
npm run lint           # ESLint
npm run format         # Prettier
npm run migration:run  # Run TypeORM migrations
```
