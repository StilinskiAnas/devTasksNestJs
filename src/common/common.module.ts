/**
 * Common Module
 * ==============
 * Registers all cross-cutting concerns: middleware, guards, filters, interceptors.
 *
 * KEY CONCEPT: MiddlewareConsumer
 * Unlike guards and interceptors (which can be registered globally via APP_GUARD/APP_INTERCEPTOR),
 * middleware must be registered using the MiddlewareConsumer in a module's configure() method.
 *
 * The NestModule interface requires implementing configure(consumer: MiddlewareConsumer).
 * consumer.apply() takes middleware classes, and .forRoutes() specifies which routes they apply to.
 *
 * KEY CONCEPT: APP_GUARD, APP_INTERCEPTOR, APP_FILTER
 * NestJS provides special injection tokens to register global providers:
 * - APP_GUARD: Registers a guard that runs on every route
 * - APP_INTERCEPTOR: Registers an interceptor that runs on every route
 * - APP_FILTER: Registers an exception filter that catches all errors
 *
 * These are registered as providers, which means they participate in DI
 * and can inject other services (unlike useGlobalPipes() in main.ts).
 */
import { Module, NestModule, MiddlewareConsumer } from '@nestjs/common';
import { APP_FILTER, APP_INTERCEPTOR } from '@nestjs/core';
import { CorrelationIdMiddleware } from './middleware/correlation-id.middleware';
import { RequestLoggingMiddleware } from './middleware/request-logging.middleware';
import { HttpExceptionFilter } from './filters/http-exception.filter';
import { AllExceptionsFilter } from './filters/all-exceptions.filter';
import { TransformInterceptor } from './interceptors/transform.interceptor';
import { LoggingInterceptor } from './interceptors/logging.interceptor';
import { TimeoutInterceptor } from './interceptors/timeout.interceptor';

@Module({
  providers: [
    // -- Global Exception Filters ----------------------------------------
    // Order matters! AllExceptionsFilter catches everything that HttpExceptionFilter doesn't.
    // NestJS processes filters in reverse order -- last registered = first to run.
    {
      provide: APP_FILTER,
      useClass: AllExceptionsFilter,
    },
    {
      provide: APP_FILTER,
      useClass: HttpExceptionFilter,
    },

    // -- Global Interceptors ---------------------------------------------
    // Interceptors run in the order they are registered.
    {
      provide: APP_INTERCEPTOR,
      useClass: TransformInterceptor,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: LoggingInterceptor,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: TimeoutInterceptor,
    },

    // NOTE: RolesGuard is registered in AuthModule (AFTER JwtAuthGuard)
    // to ensure request.user is populated before role checking occurs.
  ],
})
export class CommonModule implements NestModule {
  /**
   * Configure middleware for this module.
   * Middleware runs in the order it's applied.
   */
  configure(consumer: MiddlewareConsumer) {
    consumer
      .apply(CorrelationIdMiddleware, RequestLoggingMiddleware)
      // Apply to all routes -- '*' matches every path
      .forRoutes('*');
  }
}
