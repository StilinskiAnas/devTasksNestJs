# NestJS Concepts Guide

A complete walkthrough of every NestJS concept used in this project, ordered the same way you'd implement them from scratch.

---

## Table of Contents

1. [Project Bootstrap](#1-project-bootstrap)
2. [Modules](#2-modules)
3. [Configuration & Environment Validation](#3-configuration--environment-validation)
4. [Database Integration (TypeORM)](#4-database-integration-typeorm)
5. [Entities & Relationships](#5-entities--relationships)
6. [DTOs & Validation](#6-dtos--validation)
7. [Services & Dependency Injection](#7-services--dependency-injection)
8. [Controllers & Routing](#8-controllers--routing)
9. [Middleware](#9-middleware)
10. [Exception Filters](#10-exception-filters)
11. [Pipes](#11-pipes)
12. [Guards](#12-guards)
13. [Interceptors](#13-interceptors)
14. [Custom Decorators](#14-custom-decorators)
15. [Authentication (Passport + JWT)](#15-authentication-passport--jwt)
16. [Authorization (RBAC)](#16-authorization-rbac)
17. [Nested Routes & Sub-Resources](#17-nested-routes--sub-resources)
18. [Database Transactions](#18-database-transactions)
19. [Complex QueryBuilder Queries](#19-complex-querybuilder-queries)
20. [WebSockets (Real-Time)](#20-websockets-real-time)
21. [Scheduled Tasks (Cron)](#21-scheduled-tasks-cron)
22. [Health Checks](#22-health-checks)
23. [Swagger / OpenAPI Documentation](#23-swagger--openapi-documentation)
24. [Request Lifecycle Summary](#24-request-lifecycle-summary)

---

## 1. Project Bootstrap

**File:** `src/main.ts`

The entry point creates the NestJS application, configures global behavior, and starts the server.

```ts
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';

async function bootstrap() {
  // Create the app from the root module — initializes the IoC container,
  // resolves all dependencies, creates the HTTP server
  const app = await NestFactory.create(AppModule);

  // Global prefix: all routes start with /api
  app.setGlobalPrefix('api', {
    exclude: ['health'], // health check stays at /health
  });

  // Global validation pipe — validates every incoming request body
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,             // strip unknown properties
      forbidNonWhitelisted: true,  // throw on unknown properties
      transform: true,             // auto-transform payloads to DTO instances
      transformOptions: {
        enableImplicitConversion: true, // "1" → 1 for query params
      },
    }),
  );

  // CORS — allow frontend at a different origin to call the API
  app.enableCors({
    origin: 'http://localhost:3001',
    credentials: true,
  });

  // Graceful shutdown — clean up DB connections, WebSockets on SIGTERM
  app.enableShutdownHooks();

  await app.listen(3000);
}
bootstrap();
```

**Key takeaways:**
- `NestFactory.create()` boots the entire dependency injection container
- Global pipes set here apply to every route but **cannot** inject dependencies (use `APP_PIPE` provider for that)
- `whitelist: true` + `forbidNonWhitelisted: true` is a security best practice — prevents mass-assignment attacks

---

## 2. Modules

**File:** `src/app.module.ts`

Modules are the fundamental organizational unit. Every NestJS app has a root module that imports all feature modules.

```ts
@Module({
  imports: [
    // Infrastructure
    ConfigModule,      // env vars
    DatabaseModule,    // TypeORM + PostgreSQL

    // Shared
    CommonModule,      // filters, interceptors, middleware

    // Features
    UsersModule,
    AuthModule,
    TasksModule,
    CommentsModule,
    NotificationsModule,
    AnalyticsModule,
  ],
})
export class AppModule {}
```

The `@Module()` decorator accepts four properties:

| Property      | Purpose |
|---------------|---------|
| `imports`     | Other modules whose exported providers this module needs |
| `controllers` | Controllers that handle HTTP requests |
| `providers`   | Services instantiated by the DI container |
| `exports`     | Providers available to modules that import this one |

**Feature module example** (`src/users/users.module.ts`):

```ts
@Module({
  imports: [
    TypeOrmModule.forFeature([User]), // register entity → creates Repository<User>
  ],
  controllers: [UsersController],
  providers: [UsersService],
  exports: [UsersService], // AuthModule needs UsersService
})
export class UsersModule {}
```

---

## 3. Configuration & Environment Validation

**Files:** `src/config/config.module.ts`, `src/config/config.validation.ts`

NestJS provides `@nestjs/config` for managing environment variables with type safety and validation.

```ts
// config.module.ts
@Module({
  imports: [
    NestConfigModule.forRoot({
      isGlobal: true,          // ConfigService available everywhere without imports
      validationSchema: configValidationSchema,
      validationOptions: {
        allowUnknown: true,    // don't fail on system env vars
        abortEarly: false,     // show ALL validation errors, not just the first
      },
      expandVariables: true,   // support ${VAR} syntax in .env files
    }),
  ],
})
export class ConfigModule {}
```

```ts
// config.validation.ts — Joi schema
import * as Joi from 'joi';

export const configValidationSchema = Joi.object({
  NODE_ENV: Joi.string().valid('development', 'production', 'test').default('development'),
  APP_PORT: Joi.number().default(3000),

  DB_HOST: Joi.string().default('localhost'),
  DB_PORT: Joi.number().default(5432),
  DB_USERNAME: Joi.string().default('devtasks'),
  DB_PASSWORD: Joi.string().default('devtasks_password'),
  DB_DATABASE: Joi.string().default('devtasks_db'),

  JWT_SECRET: Joi.string().default('default-jwt-secret-change-in-production'),
  JWT_EXPIRATION: Joi.string().default('15m'),
});
```

**Why validate at startup?** Without validation, a missing `DB_HOST` would only cause an error when the first database query runs. With Joi validation, the app fails immediately with a clear message.

---

## 4. Database Integration (TypeORM)

**File:** `src/database/database.module.ts`

TypeORM is configured asynchronously to inject `ConfigService` for reading env vars.

```ts
@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres',
        host: configService.get<string>('DB_HOST'),
        port: configService.get<number>('DB_PORT'),
        username: configService.get<string>('DB_USERNAME'),
        password: configService.get<string>('DB_PASSWORD'),
        database: configService.get<string>('DB_DATABASE'),

        autoLoadEntities: true,  // auto-register entities from forFeature()
        synchronize: configService.get('NODE_ENV') === 'development', // auto-create tables
      }),
    }),
  ],
})
export class DatabaseModule {}
```

**Two configuration patterns:**
- `forRoot(options)` — static configuration, values known at compile time
- `forRootAsync({ useFactory })` — dynamic configuration with DI, values from env/config

**`synchronize` vs migrations:**
- `synchronize: true` — TypeORM auto-creates/updates tables. Only safe in development.
- Migrations — manual SQL scripts for production. Predictable, reversible, auditable.

---

## 5. Entities & Relationships

**Files:** `src/users/entities/user.entity.ts`, `src/tasks/entities/task.entity.ts`

Entities are classes decorated with `@Entity()` that map to database tables.

### Basic entity with lifecycle hooks

```ts
@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  email: string;

  @Column()
  @Exclude()  // never include in API responses
  password: string;

  @Column({ name: 'first_name' })
  firstName: string;

  @Column({ type: 'enum', enum: UserRole, default: UserRole.USER })
  role: UserRole;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @DeleteDateColumn({ name: 'deleted_at' })  // soft delete
  deletedAt: Date;

  // Lifecycle hook — hash password before saving to DB
  @BeforeInsert()
  async hashPassword() {
    if (this.password) {
      this.password = await bcrypt.hash(this.password, 10);
    }
  }
}
```

### All relationship types in one entity

```ts
@Entity('tasks')
export class Task {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  title: string;

  // --- ManyToOne: Many tasks → one user ---
  // Creates a foreign key column (creator_id) in the tasks table
  @Column({ name: 'creator_id' })
  creatorId: string;

  @ManyToOne(() => User, { eager: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'creator_id' })
  creator: User;

  // --- ManyToMany: Many tasks ↔ many tags ---
  // @JoinTable creates the pivot table 'task_tags'
  // Only ONE side of a ManyToMany should have @JoinTable
  @ManyToMany(() => Tag, { eager: true })
  @JoinTable({
    name: 'task_tags',
    joinColumn: { name: 'task_id' },
    inverseJoinColumn: { name: 'tag_id' },
  })
  tags: Tag[];

  // --- Soft delete ---
  @DeleteDateColumn({ name: 'deleted_at' })
  deletedAt: Date;
}
```

**Key decorators:**

| Decorator | Purpose |
|-----------|---------|
| `@Entity('table_name')` | Maps class to a DB table |
| `@PrimaryGeneratedColumn('uuid')` | Auto-generated UUID primary key |
| `@Column()` | Regular column |
| `@CreateDateColumn()` | Auto-set on INSERT |
| `@UpdateDateColumn()` | Auto-updated on UPDATE |
| `@DeleteDateColumn()` | Enables soft delete |
| `@ManyToOne()` | FK relationship (many → one) |
| `@ManyToMany()` + `@JoinTable()` | Pivot table relationship |
| `@BeforeInsert()` | Lifecycle hook before DB insert |

---

## 6. DTOs & Validation

**Files:** `src/users/dto/create-user.dto.ts`, `src/common/dto/pagination-query.dto.ts`

DTOs (Data Transfer Objects) define the shape and validation rules for incoming data.

### Request DTO with validation

```ts
import { IsString, IsEmail, MinLength, Matches, IsOptional, IsEnum } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateUserDto {
  @ApiProperty({ example: 'john@example.com' })
  @IsEmail({}, { message: 'Please provide a valid email address' })
  email: string;

  @ApiProperty({ example: 'Password123', minLength: 8 })
  @IsString()
  @MinLength(8)
  @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, {
    message: 'Password must contain uppercase, lowercase, and number',
  })
  password: string;

  @ApiProperty({ example: 'John' })
  @IsString()
  @MinLength(1)
  firstName: string;

  @ApiPropertyOptional({ enum: UserRole, default: UserRole.USER })
  @IsOptional()
  @IsEnum(UserRole)
  role?: UserRole;
}
```

### Reusable pagination DTO

```ts
export class PaginationQueryDto {
  @ApiPropertyOptional({ default: 1, minimum: 1 })
  @IsOptional()
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({ default: 10, minimum: 1, maximum: 100 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 10;
}
```

### Generic paginated response

```ts
export class PaginatedResponse<T> {
  data: T[];
  meta: {
    page: number;
    limit: number;
    totalItems: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };

  constructor(data: T[], totalItems: number, page: number, limit: number) {
    this.data = data;
    const totalPages = Math.ceil(totalItems / limit);
    this.meta = {
      page, limit, totalItems, totalPages,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1,
    };
  }
}
```

**How validation works:** The global `ValidationPipe` in `main.ts` automatically validates incoming requests against DTO decorators. Invalid requests get a 400 response before reaching the controller.

---

## 7. Services & Dependency Injection

**File:** `src/users/users.service.ts`

Services contain business logic and are `@Injectable()` providers that participate in NestJS dependency injection.

```ts
@Injectable()
export class UsersService {
  constructor(
    // @InjectRepository injects the TypeORM repository for this entity
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,
  ) {}

  async create(createUserDto: CreateUserDto): Promise<User> {
    // Check for duplicate email
    const existing = await this.usersRepository.findOne({
      where: { email: createUserDto.email },
    });
    if (existing) {
      throw new ConflictException('A user with this email already exists');
    }

    // create() builds the entity instance (does NOT save to DB)
    // save() persists it to the database
    const user = this.usersRepository.create(createUserDto);
    return this.usersRepository.save(user);
  }

  async findOne(id: string): Promise<User> {
    const user = await this.usersRepository.findOne({ where: { id } });
    if (!user) {
      throw new NotFoundException(`User with ID "${id}" not found`);
    }
    return user;
  }

  async findAll(query: PaginationQueryDto): Promise<PaginatedResponse<User>> {
    const page = query.page || 1;
    const limit = query.limit || 10;

    const [users, total] = await this.usersRepository
      .createQueryBuilder('user')
      .orderBy('user.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return new PaginatedResponse(users, total, page, limit);
  }

  async update(id: string, dto: UpdateUserDto): Promise<User> {
    // preload() loads entity from DB and applies partial update
    const user = await this.usersRepository.preload({ id, ...dto });
    if (!user) throw new NotFoundException(`User "${id}" not found`);
    return this.usersRepository.save(user);
  }

  async remove(id: string): Promise<void> {
    const user = await this.findOne(id);
    // softRemove() sets deletedAt instead of deleting the row
    await this.usersRepository.softRemove(user);
  }
}
```

**Key repository methods:**

| Method | Purpose |
|--------|---------|
| `create(dto)` | Build entity instance (no DB call) |
| `save(entity)` | INSERT or UPDATE to database |
| `findOne({ where })` | Find single record |
| `preload({ id, ...partial })` | Load + merge partial update |
| `softRemove(entity)` | Set `deletedAt` timestamp |
| `createQueryBuilder('alias')` | Start building complex SQL |

---

## 8. Controllers & Routing

**File:** `src/users/users.controller.ts`

Controllers handle HTTP requests, parse input, call services, and return responses.

```ts
@ApiTags('Users')
@ApiBearerAuth('access-token')
@Controller('users')  // base path: /api/users
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('me')
  @ApiOperation({ summary: 'Get current user profile' })
  getProfile(@CurrentUser() user: ActiveUser) {
    return this.usersService.findOne(user.id);
  }

  @Get()
  @Roles(UserRole.ADMIN)  // only admins
  findAll(@Query() pagination: PaginationQueryDto) {
    return this.usersService.findAll(pagination);
  }

  @Get(':id')
  @Roles(UserRole.ADMIN)
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.usersService.findOne(id);
  }

  @Patch('me')
  updateProfile(
    @CurrentUser() user: ActiveUser,
    @Body() dto: UpdateUserDto,
  ) {
    return this.usersService.update(user.id, dto);
  }

  @Delete(':id')
  @Roles(UserRole.ADMIN)
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.usersService.remove(id);
  }
}
```

**Parameter decorators:**

| Decorator | Extracts |
|-----------|----------|
| `@Body()` | Request body |
| `@Param('id')` | Route parameter `:id` |
| `@Query()` | Query string `?page=1&limit=10` |
| `@Req()` | Full Express request object |
| `@CurrentUser()` | Custom — authenticated user from JWT |

---

## 9. Middleware

**File:** `src/common/middleware/correlation-id.middleware.ts`

Middleware runs **before** guards, interceptors, and route handlers. It's the earliest point in the request lifecycle.

```ts
@Injectable()
export class CorrelationIdMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction) {
    // Use existing correlation ID or generate a new one
    const correlationId = (req.headers['x-correlation-id'] as string) || randomUUID();

    // Attach to request for downstream logging
    (req as Request & { correlationId: string }).correlationId = correlationId;

    // Echo back in response headers
    res.setHeader('X-Correlation-Id', correlationId);

    next(); // pass control to the next middleware/handler
  }
}
```

**Registration** — middleware is registered via `MiddlewareConsumer` in a module:

```ts
export class CommonModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer
      .apply(CorrelationIdMiddleware, RequestLoggingMiddleware)
      .forRoutes('*');  // apply to all routes
  }
}
```

---

## 10. Exception Filters

**File:** `src/common/filters/http-exception.filter.ts`

Exception filters catch errors thrown during request processing and format consistent error responses.

```ts
@Catch(HttpException)  // only catch HttpException (and subclasses)
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: HttpException, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();
    const status = exception.getStatus();

    const errorResponse = {
      statusCode: status,
      timestamp: new Date().toISOString(),
      path: request.url,
      method: request.method,
      ...(typeof exception.getResponse() === 'string'
        ? { message: exception.getResponse() }
        : (exception.getResponse() as object)),
    };

    // Only log 5xx as errors, 4xx as warnings
    if (status >= 500) {
      this.logger.error(`${request.method} ${request.url} ${status}`, exception.stack);
    }

    response.status(status).json(errorResponse);
  }
}
```

**Registration** — filters are registered globally via `APP_FILTER`:

```ts
// In CommonModule providers:
{ provide: APP_FILTER, useClass: AllExceptionsFilter },  // catch-all (registered first)
{ provide: APP_FILTER, useClass: HttpExceptionFilter },  // HTTP-specific (runs first due to reverse order)
```

**NestJS processes filters in reverse registration order** — last registered runs first.

---

## 11. Pipes

**File:** `src/common/pipes/parse-uuid.pipe.ts`

Pipes transform or validate data before it reaches the route handler.

```ts
@Injectable()
export class ParseUUIDv4Pipe implements PipeTransform<string> {
  private readonly uuidV4Regex =
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

  transform(value: string): string {
    if (!this.uuidV4Regex.test(value)) {
      throw new BadRequestException(`"${value}" is not a valid UUID v4`);
    }
    return value;
  }
}
```

**Usage in controllers:**

```ts
@Get(':id')
findOne(@Param('id', ParseUUIDPipe) id: string) { ... }
```

**Two pipe use cases:**
1. **Transformation** — convert types (string → number)
2. **Validation** — reject invalid input (throw `BadRequestException`)

---

## 12. Guards

**File:** `src/common/guards/roles.guard.ts`

Guards determine whether a request should be handled. They implement `CanActivate` and return `true` (allow) or `false` (deny → 403).

```ts
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    // Read @Roles() metadata from the handler and controller
    const requiredRoles = this.reflector.getAllAndOverride<UserRole[]>(ROLES_KEY, [
      context.getHandler(),  // check method first
      context.getClass(),    // then check controller
    ]);

    // No @Roles() decorator → allow access
    if (!requiredRoles || requiredRoles.length === 0) return true;

    // Check if the user has a required role
    const { user } = context.switchToHttp().getRequest();
    if (!user) return false;

    return requiredRoles.includes(user.role);
  }
}
```

**Global guard registration** — guards registered via `APP_GUARD` run on every route:

```ts
// In AuthModule providers (order matters!):
{ provide: APP_GUARD, useClass: JwtAuthGuard },  // runs first — populates request.user
{ provide: APP_GUARD, useClass: RolesGuard },     // runs second — checks user.role
```

---

## 13. Interceptors

**File:** `src/common/interceptors/transform.interceptor.ts`

Interceptors wrap the route handler execution, allowing you to run logic before and/or after the handler using RxJS.

### Response envelope (wraps every response)

```ts
@Injectable()
export class TransformInterceptor<T> implements NestInterceptor<T, ResponseEnvelope<T>> {
  intercept(context: ExecutionContext, next: CallHandler): Observable<ResponseEnvelope<T>> {
    return next.handle().pipe(
      map((data) => ({
        data,
        statusCode: context.switchToHttp().getResponse().statusCode,
        timestamp: new Date().toISOString(),
      })),
    );
  }
}
```

Every API response becomes: `{ data: ..., statusCode: 200, timestamp: "..." }`

### Request timeout

```ts
@Injectable()
export class TimeoutInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    return next.handle().pipe(
      timeout(30000), // 30 seconds
      catchError((err) => {
        if (err instanceof TimeoutError) {
          return throwError(() => new RequestTimeoutException());
        }
        return throwError(() => err);
      }),
    );
  }
}
```

### Activity logging (interceptor + custom decorator)

```ts
// Decorator: marks which entity type to log
export const LOG_ACTIVITY_KEY = 'logActivity';
export const LogActivity = (entityType: string) => SetMetadata(LOG_ACTIVITY_KEY, entityType);

// Interceptor: reads the decorator metadata and logs after handler completes
@Injectable()
export class ActivityLogInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler) {
    const entityType = this.reflector.get<string>(LOG_ACTIVITY_KEY, context.getHandler());
    if (!entityType) return next.handle();

    return next.handle().pipe(
      tap(async (responseData) => {
        await this.activityLogService.log({
          action: methodToAction[request.method],
          entityType,
          entityId: params.id || responseData?.id,
          userId: user?.id,
        });
      }),
    );
  }
}
```

**Registration:**

```ts
// In CommonModule providers:
{ provide: APP_INTERCEPTOR, useClass: TransformInterceptor },
{ provide: APP_INTERCEPTOR, useClass: LoggingInterceptor },
{ provide: APP_INTERCEPTOR, useClass: TimeoutInterceptor },
```

---

## 14. Custom Decorators

**Files:** `src/common/decorators/`

### Metadata decorator — `@Public()`

Opts a route out of global JWT authentication:

```ts
export const IS_PUBLIC_KEY = 'isPublic';
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);

// Usage:
@Public()
@Post('login')
login() { ... }
```

### Metadata decorator — `@Roles()`

Restricts access by user role:

```ts
export const ROLES_KEY = 'roles';
export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES_KEY, roles);

// Usage:
@Roles(UserRole.ADMIN, UserRole.MANAGER)
@Get('admin-only')
adminEndpoint() { ... }
```

### Parameter decorator — `@CurrentUser()`

Extracts the authenticated user from the request:

```ts
export const CurrentUser = createParamDecorator(
  (data: keyof ActiveUser | undefined, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    const user = request.user as ActiveUser;
    return data ? user?.[data] : user;  // optionally extract a specific field
  },
);

// Usage:
@Get('me')
getProfile(@CurrentUser() user: ActiveUser) { ... }

@Get('email')
getEmail(@CurrentUser('email') email: string) { ... }
```

**How custom decorators work with guards:** Decorators like `@Public()` and `@Roles()` store metadata using `SetMetadata()`. Guards read this metadata using `Reflector` to make access decisions.

---

## 15. Authentication (Passport + JWT)

**Files:** `src/auth/`

### Passport strategy — validates JWT tokens

```ts
@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(configService: ConfigService, private usersService: UsersService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.get<string>('JWT_SECRET'),
    });
  }

  // Called after JWT is verified — return value becomes request.user
  async validate(payload: JwtPayload): Promise<ActiveUser> {
    const user = await this.usersService.findOne(payload.sub);
    if (!user) throw new UnauthorizedException('User no longer exists');

    return { id: payload.sub, email: payload.email, role: user.role };
  }
}
```

### Global JWT guard with @Public() bypass

```ts
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  constructor(private reflector: Reflector) { super(); }

  canActivate(context: ExecutionContext) {
    // Check for @Public() decorator — skip JWT if found
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) return true;

    return super.canActivate(context); // delegate to Passport
  }
}
```

### Token generation and rotation

```ts
// In AuthService:
private async generateTokens(user: User, manager?: EntityManager) {
  const payload = { sub: user.id, email: user.email, role: user.role };

  // Short-lived access token
  const accessToken = this.jwtService.sign(payload);

  // Long-lived refresh token (different secret)
  const refreshToken = this.jwtService.sign(payload, {
    secret: this.configService.get('JWT_REFRESH_SECRET'),
    expiresIn: this.configService.get('JWT_REFRESH_EXPIRATION'),
  });

  // Store refresh token in DB for revocation support
  const entity = this.refreshTokenRepository.create({
    token: refreshToken,
    userId: user.id,
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
  });
  await (manager || this.refreshTokenRepository).save(entity);

  return { accessToken, refreshToken };
}
```

### Auth module wiring

```ts
@Module({
  imports: [
    PassportModule.register({ defaultStrategy: 'jwt' }),
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.get('JWT_SECRET'),
        signOptions: { expiresIn: config.get('JWT_EXPIRATION') },
      }),
    }),
    TypeOrmModule.forFeature([RefreshToken]),
    UsersModule,
  ],
  providers: [
    AuthService,
    JwtStrategy,
    LocalStrategy,
    JwtRefreshStrategy,
    // Global guards — order matters!
    { provide: APP_GUARD, useClass: JwtAuthGuard },   // populates request.user
    { provide: APP_GUARD, useClass: RolesGuard },      // checks user.role
  ],
})
export class AuthModule {}
```

**The "secure by default" pattern:** By registering `JwtAuthGuard` as `APP_GUARD`, every route requires authentication. Public routes opt out with `@Public()`. You can never accidentally create an unprotected endpoint.

---

## 16. Authorization (RBAC)

Role-Based Access Control uses three components working together:

```
@Roles(UserRole.ADMIN) → stores metadata → RolesGuard reads it → allows/denies
```

```ts
// 1. Enum defines available roles
export enum UserRole {
  ADMIN = 'admin',
  MANAGER = 'manager',
  USER = 'user',
}

// 2. Decorator stores required roles as metadata
export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES_KEY, roles);

// 3. Guard reads metadata and checks user's role
@Injectable()
export class RolesGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<UserRole[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!requiredRoles) return true;

    const { user } = context.switchToHttp().getRequest();
    return requiredRoles.includes(user.role);
  }
}

// 4. Usage in controllers
@Roles(UserRole.ADMIN)
@Delete(':id')
remove(@Param('id') id: string) { ... }
```

---

## 17. Nested Routes & Sub-Resources

**File:** `src/comments/comments.controller.ts`

Comments are a sub-resource of tasks — accessed through the parent URL.

```ts
@Controller('tasks/:taskId/comments')  // nested under tasks
export class CommentsController {
  constructor(private readonly commentsService: CommentsService) {}

  // POST /api/tasks/:taskId/comments
  @Post()
  create(
    @Param('taskId', ParseUUIDPipe) taskId: string,
    @Body() dto: CreateCommentDto,
    @CurrentUser() user: ActiveUser,
  ) {
    return this.commentsService.create(taskId, dto, user.id);
  }

  // GET /api/tasks/:taskId/comments
  @Get()
  findAll(@Param('taskId', ParseUUIDPipe) taskId: string) {
    return this.commentsService.findAllByTask(taskId);
  }

  // GET /api/tasks/:taskId/comments/:id
  @Get(':id')
  findOne(
    @Param('taskId', ParseUUIDPipe) taskId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.commentsService.findOne(taskId, id);
  }
}
```

The `:taskId` from the base path is available in every method via `@Param('taskId')`.

---

## 18. Database Transactions

**File:** `src/auth/auth.service.ts`

Transactions ensure multiple DB operations succeed or fail together (atomicity).

```ts
async refreshTokens(userId: string, refreshToken: string) {
  // ... validate existing token ...

  // Create a QueryRunner for manual transaction control
  const queryRunner = this.dataSource.createQueryRunner();
  await queryRunner.connect();
  await queryRunner.startTransaction();

  try {
    // 1. Revoke old token
    existingToken.isRevoked = true;
    await queryRunner.manager.save(existingToken);

    // 2. Generate new tokens (uses same transaction manager)
    const tokens = await this.generateTokens(user, queryRunner.manager);

    // 3. Commit — both operations succeed
    await queryRunner.commitTransaction();
    return tokens;
  } catch (error) {
    // If anything fails, roll back — old token stays valid
    await queryRunner.rollbackTransaction();
    throw error;
  } finally {
    // Always release the QueryRunner
    await queryRunner.release();
  }
}
```

**Why use transactions here?** If creating the new refresh token fails after revoking the old one, the user would be locked out. The transaction ensures both operations succeed or neither does.

---

## 19. Complex QueryBuilder Queries

**File:** `src/tasks/tasks.service.ts`

The `findAll` method demonstrates filtering, searching, subqueries, sorting, and pagination — all in one query.

```ts
async findAll(filterDto: FilterTasksDto): Promise<PaginatedResponse<Task>> {
  const { status, priority, search, dueDateFrom, dueDateTo,
          sortBy, sortOrder, tagIds, page, limit } = filterDto;

  const queryBuilder = this.tasksRepository
    .createQueryBuilder('task')
    .leftJoinAndSelect('task.creator', 'creator')
    .leftJoinAndSelect('task.assignee', 'assignee')
    .leftJoinAndSelect('task.category', 'category')
    .leftJoinAndSelect('task.tags', 'tag');

  // Exact match filters
  if (status)     queryBuilder.andWhere('task.status = :status', { status });
  if (priority)   queryBuilder.andWhere('task.priority = :priority', { priority });
  if (assigneeId) queryBuilder.andWhere('task.assigneeId = :assigneeId', { assigneeId });

  // Full-text search (case-insensitive, PostgreSQL ILIKE)
  if (search) {
    queryBuilder.andWhere(
      '(task.title ILIKE :search OR task.description ILIKE :search)',
      { search: `%${search}%` },
    );
  }

  // Date range filter
  if (dueDateFrom) queryBuilder.andWhere('task.dueDate >= :dueDateFrom', { dueDateFrom });
  if (dueDateTo)   queryBuilder.andWhere('task.dueDate <= :dueDateTo', { dueDateTo });

  // Tag filter — subquery to find tasks matching ALL specified tags
  if (tagIds?.length) {
    queryBuilder.andWhere((qb) => {
      const subQuery = qb.subQuery()
        .select('taskTag.task_id')
        .from('task_tags', 'taskTag')
        .where('taskTag.tag_id IN (:...tagIds)')
        .groupBy('taskTag.task_id')
        .having('COUNT(DISTINCT taskTag.tag_id) = :tagCount')
        .getQuery();
      return `task.id IN ${subQuery}`;
    });
    queryBuilder.setParameters({ tagIds, tagCount: tagIds.length });
  }

  // Dynamic sorting with whitelist validation
  const validSortColumns: Record<string, string> = {
    createdAt: 'task.createdAt', dueDate: 'task.dueDate',
    priority: 'task.priority',  title: 'task.title',
  };
  queryBuilder.orderBy(validSortColumns[sortBy || 'createdAt'], sortOrder || 'DESC');

  // Pagination
  queryBuilder.skip((page - 1) * limit).take(limit);

  const [tasks, total] = await queryBuilder.getManyAndCount();
  return new PaginatedResponse(tasks, total, page, limit);
}
```

### Aggregation queries (analytics)

```ts
async getTasksByStatus() {
  const result = await this.tasksRepository
    .createQueryBuilder('task')
    .select('task.status', 'status')
    .addSelect('COUNT(*)', 'count')
    .groupBy('task.status')
    .getRawMany();

  return result.map((row) => ({
    status: row.status,
    count: parseInt(row.count, 10),
  }));
}
```

---

## 20. WebSockets (Real-Time)

**File:** `src/notifications/notifications.gateway.ts`

NestJS WebSocket gateways wrap Socket.IO for real-time bidirectional communication.

```ts
@WebSocketGateway({
  cors: { origin: '*' },
  namespace: 'notifications',  // ws://localhost:3000/notifications
})
export class NotificationsGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  constructor(private jwtService: JwtService, private configService: ConfigService) {}

  // Authenticate during WebSocket handshake
  async handleConnection(client: Socket) {
    try {
      const token = client.handshake.auth?.token || client.handshake.query?.token;
      if (!token) { client.disconnect(); return; }

      const payload = this.jwtService.verify(token as string, {
        secret: this.configService.get('JWT_SECRET'),
      });

      client.data.userId = payload.sub;
      client.join(`user:${payload.sub}`); // join personal room
    } catch {
      client.disconnect(); // reject invalid tokens
    }
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`Client disconnected: ${client.id}`);
  }

  // Listen for client events
  @SubscribeMessage('markAsRead')
  handleMarkAsRead(@ConnectedSocket() client: Socket) {
    return { event: 'markAsRead', data: { success: true } };
  }

  // Send notification to a specific user
  sendNotificationToUser(userId: string, notification: unknown) {
    this.server.to(`user:${userId}`).emit('notification', notification);
  }
}
```

**Key concepts:**
- **Rooms** — group connections by user ID for targeted messaging
- **Handshake auth** — JWT validation happens on connect, not per message
- **`@SubscribeMessage`** — listen for named events from clients
- **`server.to(room).emit()`** — send to specific room

---

## 21. Scheduled Tasks (Cron)

**File:** `src/notifications/notifications.cron.ts`

`@nestjs/schedule` provides decorators for running code on a schedule.

```ts
import { Cron, CronExpression } from '@nestjs/schedule';

@Injectable()
export class NotificationsCron {
  constructor(
    @InjectRepository(Task) private tasksRepository: Repository<Task>,
    private notificationsService: NotificationsService,
  ) {}

  @Cron(CronExpression.EVERY_HOUR)
  async checkDueSoonTasks() {
    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);

    const dueSoonTasks = await this.tasksRepository.find({
      where: {
        dueDate: LessThan(tomorrow),
        status: TaskStatus.TODO,
        assigneeId: Not(IsNull()),
      },
      relations: ['assignee'],
    });

    for (const task of dueSoonTasks) {
      await this.notificationsService.create({
        type: NotificationType.TASK_DUE_SOON,
        message: `Task "${task.title}" is due soon`,
        userId: task.assigneeId,
        taskId: task.id,
      });
    }
  }
}
```

**Cron expression format:** `second minute hour day month day-of-week`

| Preset | Schedule |
|--------|----------|
| `CronExpression.EVERY_HOUR` | Every hour at :00 |
| `CronExpression.EVERY_DAY_AT_MIDNIGHT` | Daily at 00:00 |
| `'0 0 9 * * 1-5'` | 9 AM on weekdays |

**Requires** `ScheduleModule.forRoot()` in the module imports.

---

## 22. Health Checks

**File:** `src/health/health.controller.ts`

`@nestjs/terminus` provides health check indicators for monitoring.

```ts
@Controller('health')
export class HealthController {
  constructor(
    private health: HealthCheckService,
    private db: TypeOrmHealthIndicator,
    private memory: MemoryHealthIndicator,
  ) {}

  @Get()
  @Public()  // no auth required — load balancers need this
  @HealthCheck()
  check() {
    return this.health.check([
      () => this.db.pingCheck('database'),
      () => this.memory.checkHeap('memory_heap', 200 * 1024 * 1024),  // 200MB
      () => this.memory.checkRSS('memory_rss', 300 * 1024 * 1024),   // 300MB
    ]);
  }
}
```

Used for Kubernetes liveness/readiness probes and load balancer health checks.

---

## 23. Swagger / OpenAPI Documentation

**File:** `src/main.ts`

NestJS auto-generates OpenAPI specs from controller/DTO decorators.

```ts
const config = new DocumentBuilder()
  .setTitle('DevTasks API')
  .setDescription('Task Management API built with NestJS')
  .setVersion('1.0')
  .addBearerAuth(
    { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
    'access-token',  // referenced by @ApiBearerAuth('access-token')
  )
  .addTag('Auth', 'Authentication endpoints')
  .addTag('Tasks', 'Task CRUD and filtering')
  .build();

const document = SwaggerModule.createDocument(app, config);
SwaggerModule.setup('api/docs', app, document);
```

**Swagger decorators used in controllers and DTOs:**

| Decorator | Purpose |
|-----------|---------|
| `@ApiTags('Tasks')` | Group endpoints in Swagger UI |
| `@ApiOperation({ summary })` | Describe an endpoint |
| `@ApiResponse({ status, description })` | Document response codes |
| `@ApiBearerAuth('access-token')` | Mark endpoint as requiring JWT |
| `@ApiProperty({ example })` | Document a DTO field |
| `@ApiPropertyOptional()` | Document an optional DTO field |

Visit `http://localhost:3000/api/docs` to see the interactive Swagger UI.

---

## 24. Request Lifecycle Summary

Every request flows through NestJS in this exact order:

```
Client Request
     │
     ▼
 Middleware           (CorrelationId, RequestLogging)
     │
     ▼
 Guards               (JwtAuthGuard → RolesGuard)
     │
     ▼
 Interceptors (pre)   (Transform, Logging, Timeout — before handler)
     │
     ▼
 Pipes                (ValidationPipe, ParseUUIDPipe)
     │
     ▼
 Route Handler        (Controller method)
     │
     ▼
 Interceptors (post)  (Transform wraps response, Logging records timing)
     │
     ▼
 Exception Filters    (Only if an error was thrown anywhere above)
     │
     ▼
Client Response
```

**How each layer is registered:**

| Layer | Registration Method |
|-------|-------------------|
| Middleware | `MiddlewareConsumer` in module's `configure()` |
| Guards | `APP_GUARD` provider or `@UseGuards()` |
| Interceptors | `APP_INTERCEPTOR` provider or `@UseInterceptors()` |
| Pipes | `app.useGlobalPipes()` or `APP_PIPE` provider |
| Filters | `APP_FILTER` provider or `@UseFilters()` |

Global registration via `APP_*` tokens is preferred because it participates in dependency injection (can inject services). `app.useGlobal*()` in `main.ts` cannot.
