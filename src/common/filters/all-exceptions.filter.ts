/**
 * All Exceptions Filter (Catch-All)
 * ===================================
 * Catches ANY unhandled exception (not just HttpExceptions).
 * This is the last line of defense -- catches database errors,
 * TypeErrors, and any other unexpected errors.
 *
 * WHY have both HttpExceptionFilter and AllExceptionsFilter?
 * - HttpExceptionFilter: handles known, intentional errors (404, 401, etc.)
 * - AllExceptionsFilter: catches unexpected errors (DB connection failed, null pointer, etc.)
 *
 * In production, you never want to leak internal error details to the client.
 * This filter ensures all unexpected errors return a generic 500 response.
 */
import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    // Determine the status code
    const status =
      exception instanceof HttpException ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR;

    // Determine the error message
    const message =
      exception instanceof HttpException ? exception.getResponse() : 'Internal server error';

    // Always log unexpected errors with full stack trace
    if (!(exception instanceof HttpException)) {
      this.logger.error(
        `Unexpected error: ${request.method} ${request.url}`,
        exception instanceof Error ? exception.stack : String(exception),
      );
    }

    const errorResponse = {
      statusCode: status,
      timestamp: new Date().toISOString(),
      path: request.url,
      method: request.method,
      message:
        typeof message === 'string'
          ? message
          : (message as { message?: string }).message || 'Internal server error',
    };

    response.status(status).json(errorResponse);
  }
}
