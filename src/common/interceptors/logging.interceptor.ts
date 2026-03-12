/**
 * Logging Interceptor
 * ====================
 * Logs the method, URL, and response time of every request.
 *
 * KEY CONCEPT: Interceptor Lifecycle
 * Interceptors wrap the route handler execution:
 *   Before handler -> [Handler executes] -> After handler
 *
 * Using RxJS tap() operator, we can execute side effects (logging)
 * without modifying the response data. The tap() operator runs
 * after the handler completes, giving us access to timing info.
 */
import { Injectable, NestInterceptor, ExecutionContext, CallHandler, Logger } from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('HTTP');

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest();
    const { method, url } = request;
    const now = Date.now();

    return next.handle().pipe(
      tap(() => {
        const response = context.switchToHttp().getResponse();
        const statusCode = response.statusCode;
        const elapsed = Date.now() - now;
        this.logger.log(`${method} ${url} ${statusCode} - ${elapsed}ms`);
      }),
    );
  }
}
