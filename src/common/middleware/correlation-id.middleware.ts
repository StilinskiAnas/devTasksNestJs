/**
 * Correlation ID Middleware
 * =========================
 * Assigns a unique ID to every incoming request for tracing.
 *
 * KEY CONCEPT: Middleware in NestJS
 * Middleware runs BEFORE the route handler (and before guards/interceptors).
 * It has access to the request, response, and next() function.
 *
 * NestJS middleware works exactly like Express middleware.
 * You can use it for:
 * - Logging
 * - Authentication (though Guards are preferred in NestJS)
 * - Request transformation
 * - Adding headers
 *
 * Correlation IDs are essential for distributed systems:
 * They let you trace a single request across multiple services/logs.
 */
import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { randomUUID } from 'crypto';

@Injectable()
export class CorrelationIdMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction) {
    // Check if the client sent a correlation ID (common in microservices)
    const correlationId = (req.headers['x-correlation-id'] as string) || randomUUID();

    // Attach to request for use in logging/error handling
    (req as Request & { correlationId: string }).correlationId = correlationId;

    // Add to response headers so the client can reference it
    res.setHeader('X-Correlation-Id', correlationId);

    next();
  }
}
