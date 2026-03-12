/**
 * Transform Interceptor (Response Envelope)
 * ==========================================
 * Wraps all successful responses in a consistent envelope format.
 *
 * KEY CONCEPT: Interceptors in NestJS
 * Interceptors can transform the result returned from a route handler.
 * They implement NestInterceptor and use RxJS operators to manipulate
 * the response observable.
 *
 * The intercept() method receives:
 * - context: ExecutionContext (same as guards)
 * - next: CallHandler -- calling next.handle() invokes the route handler
 *
 * Response format:
 * {
 *   data: { ... },        // The actual response data
 *   statusCode: 200,
 *   timestamp: '2024-01-01T00:00:00.000Z'
 * }
 *
 * This ensures every API response has the same shape, making it
 * easier for frontend developers to handle responses consistently.
 */
import { Injectable, NestInterceptor, ExecutionContext, CallHandler } from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

export interface ResponseEnvelope<T> {
  data: T;
  statusCode: number;
  timestamp: string;
}

@Injectable()
export class TransformInterceptor<T> implements NestInterceptor<T, ResponseEnvelope<T>> {
  intercept(context: ExecutionContext, next: CallHandler): Observable<ResponseEnvelope<T>> {
    // next.handle() returns an Observable of the route handler's return value
    // map() transforms each emitted value
    return next.handle().pipe(
      map((data) => ({
        data,
        statusCode: context.switchToHttp().getResponse().statusCode,
        timestamp: new Date().toISOString(),
      })),
    );
  }
}
