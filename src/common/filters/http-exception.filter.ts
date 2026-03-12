/**
 * HTTP Exception Filter
 * ======================
 * Catches HttpExceptions and formats them into a consistent error response.
 *
 * KEY CONCEPT: Exception Filters in NestJS
 * Exception filters handle errors thrown during request processing.
 * They implement the ExceptionFilter interface and use @Catch() to specify
 * which exceptions they handle.
 *
 * NestJS has a built-in exception layer, but custom filters let you:
 * - Format error responses consistently
 * - Add extra info (timestamp, path, correlationId)
 * - Log errors in a specific way
 *
 * Response format:
 * {
 *   statusCode: 404,
 *   message: 'Task not found',
 *   error: 'Not Found',
 *   timestamp: '2024-01-01T00:00:00.000Z',
 *   path: '/api/tasks/123'
 * }
 */
import { ExceptionFilter, Catch, ArgumentsHost, HttpException, Logger } from '@nestjs/common';
import { Request, Response } from 'express';

@Catch(HttpException)
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: HttpException, host: ArgumentsHost) {
    // ArgumentsHost is a wrapper around the handler's arguments
    // switchToHttp() gives us access to the HTTP-specific request/response
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();
    const status = exception.getStatus();
    const exceptionResponse = exception.getResponse();

    // Build a consistent error response
    const errorResponse = {
      statusCode: status,
      timestamp: new Date().toISOString(),
      path: request.url,
      method: request.method,
      // Handle both string and object exception responses
      ...(typeof exceptionResponse === 'string'
        ? { message: exceptionResponse }
        : (exceptionResponse as object)),
    };

    // Log the error (but don't log 4xx client errors as errors)
    if (status >= 500) {
      this.logger.error(`${request.method} ${request.url} ${status}`, exception.stack);
    } else {
      this.logger.warn(`${request.method} ${request.url} ${status} - ${exception.message}`);
    }

    response.status(status).json(errorResponse);
  }
}
