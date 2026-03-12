/**
 * Timeout Interceptor
 * ====================
 * Automatically times out requests that take longer than the specified duration.
 *
 * KEY CONCEPT: RxJS Operators in Interceptors
 * NestJS interceptors use RxJS, giving you access to powerful operators:
 * - timeout(): Errors if the observable doesn't complete within the duration
 * - catchError(): Catches the TimeoutError and throws an HTTP exception
 *
 * This prevents slow database queries or external API calls from
 * hanging indefinitely and consuming server resources.
 */
import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  RequestTimeoutException,
} from '@nestjs/common';
import { Observable, throwError, TimeoutError } from 'rxjs';
import { catchError, timeout } from 'rxjs/operators';

@Injectable()
export class TimeoutInterceptor implements NestInterceptor {
  /** Default timeout in milliseconds */
  private readonly timeoutMs = 30000; // 30 seconds

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    return next.handle().pipe(
      // timeout() will throw a TimeoutError if the handler doesn't complete in time
      timeout(this.timeoutMs),
      catchError((err) => {
        if (err instanceof TimeoutError) {
          return throwError(() => new RequestTimeoutException('Request timed out'));
        }
        return throwError(() => err);
      }),
    );
  }
}
