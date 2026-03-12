/**
 * Application Entry Point (Bootstrap)
 * =====================================
 * This is where the NestJS application starts. The bootstrap function:
 *
 * 1. Creates the NestJS application instance from the root AppModule
 * 2. Configures global middleware (pipes, filters, interceptors)
 * 3. Sets up Swagger API documentation
 * 4. Enables CORS for cross-origin requests
 * 5. Starts listening on the configured port
 *
 * KEY CONCEPT: NestJS Application Lifecycle
 * ------------------------------------------
 * NestJS has a well-defined lifecycle:
 *   1. Module initialization (resolve dependencies)
 *   2. onModuleInit() hooks
 *   3. onApplicationBootstrap() hooks
 *   4. Listen for connections
 *   5. onModuleDestroy() hooks (on shutdown)
 *   6. beforeApplicationShutdown() hooks
 *   7. onApplicationShutdown() hooks
 *
 * Global elements set here apply to EVERY route in the application,
 * unlike module-level elements which only apply within their module scope.
 */

import { NestFactory } from '@nestjs/core';
import { ValidationPipe, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';

async function bootstrap() {
  // Create the NestJS application
  // NestFactory.create() initializes the IoC container, resolves all dependencies,
  // and creates an Express (default) or Fastify HTTP server underneath
  const app = await NestFactory.create(AppModule, {
    // Logger levels: control what gets logged to the console
    logger: ['log', 'error', 'warn', 'debug', 'verbose'],
  });

  // Get ConfigService to access environment variables
  // ConfigService is available because ConfigModule is imported globally in AppModule
  const configService = app.get(ConfigService);

  // ─── Global Prefix ───────────────────────────────────────────────
  // All routes will be prefixed with /api (e.g., /api/tasks, /api/auth/login)
  // This is a common pattern to namespace your API endpoints
  app.setGlobalPrefix('api', {
    // Exclude health check from the prefix so it's accessible at /health
    exclude: ['health'],
  });

  // ─── Global Validation Pipe ───────────────────────────────────────
  // ValidationPipe uses class-validator decorators to validate incoming DTOs
  //
  // KEY CONCEPT: Pipes in NestJS
  // Pipes transform or validate data before it reaches the route handler.
  // Global pipes apply to every incoming request automatically.
  app.useGlobalPipes(
    new ValidationPipe({
      // whitelist: Strip properties that don't have decorators in the DTO
      // This prevents clients from sending unexpected properties (security!)
      whitelist: true,

      // forbidNonWhitelisted: Throw an error if unknown properties are sent
      // Combined with whitelist, this gives strict input validation
      forbidNonWhitelisted: true,

      // transform: Automatically transform payloads to DTO instances
      // This enables class-transformer decorators like @Type(() => Number)
      transform: true,

      // transformOptions: Configure how class-transformer works
      transformOptions: {
        // Automatically convert primitive types (string "1" -> number 1)
        enableImplicitConversion: true,
      },
    }),
  );

  // ─── CORS ─────────────────────────────────────────────────────────
  // Cross-Origin Resource Sharing: allows your API to accept requests
  // from different domains (e.g., a React frontend at localhost:3001)
  app.enableCors({
    origin: configService.get<string>('CORS_ORIGIN', 'http://localhost:3001'),
    credentials: true, // Allow cookies to be sent with requests
  });

  // ─── Swagger API Documentation ────────────────────────────────────
  // Swagger generates interactive API docs from your code decorators.
  // Visit http://localhost:3000/api/docs to see the Swagger UI.
  //
  // KEY CONCEPT: OpenAPI / Swagger
  // NestJS can auto-generate OpenAPI specs from your controllers/DTOs.
  // @ApiTags, @ApiOperation, @ApiResponse decorators add metadata.
  // class-validator decorators on DTOs auto-generate request body schemas.
  const swaggerConfig = new DocumentBuilder()
    .setTitle('DevTasks API')
    .setDescription(
      'A production-grade Task Management API built with NestJS. ' +
        'This API demonstrates authentication, authorization, CRUD operations, ' +
        'real-time notifications, and more.',
    )
    .setVersion('1.0')
    // Add JWT Bearer auth to Swagger UI — lets you test authenticated endpoints
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        name: 'Authorization',
        description: 'Enter your JWT token',
        in: 'header',
      },
      'access-token', // This name is referenced by @ApiBearerAuth('access-token')
    )
    .addTag('Auth', 'Authentication endpoints (register, login, refresh, logout)')
    .addTag('Users', 'User management endpoints')
    .addTag('Tasks', 'Task CRUD and filtering endpoints')
    .addTag('Categories', 'Task category management')
    .addTag('Tags', 'Task tag management')
    .addTag('Comments', 'Task comments (nested under tasks)')
    .addTag('Notifications', 'Real-time notifications')
    .addTag('Activity Log', 'User activity tracking')
    .addTag('Analytics', 'Dashboard and reporting')
    .addTag('Health', 'Application health checks')
    .build();

  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api/docs', app, document, {
    // Customize Swagger UI appearance
    customSiteTitle: 'DevTasks API Docs',
    swaggerOptions: {
      persistAuthorization: true, // Remember the JWT token across page refreshes
    },
  });

  // ─── Graceful Shutdown ────────────────────────────────────────────
  // Enable shutdown hooks so NestJS can clean up resources (DB connections,
  // WebSocket connections, etc.) when the process receives SIGTERM/SIGINT
  app.enableShutdownHooks();

  // ─── Start Listening ──────────────────────────────────────────────
  const port = configService.get<number>('APP_PORT', 3000);
  await app.listen(port);

  const logger = new Logger('Bootstrap');
  logger.log(`Application is running on: http://localhost:${port}`);
  logger.log(`Swagger docs available at: http://localhost:${port}/api/docs`);
  logger.log(`Environment: ${configService.get<string>('NODE_ENV', 'development')}`);
}

// Start the application
bootstrap();
