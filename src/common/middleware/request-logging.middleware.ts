/**
 * Request Logging Middleware
 * ==========================
 * Logs basic information about every incoming HTTP request.
 *
 * WHY both middleware AND interceptor logging?
 * - Middleware logs the INCOMING request (before any processing)
 * - LoggingInterceptor logs the COMPLETED request (with response status + timing)
 * Together they give you the full picture of every request's lifecycle.
 */
import { Injectable, NestMiddleware, Logger } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';

@Injectable()
export class RequestLoggingMiddleware implements NestMiddleware {
  private readonly logger = new Logger('RequestLogger');

  use(req: Request, _res: Response, next: NextFunction) {
    const { method, originalUrl, ip } = req;
    const userAgent = req.get('user-agent') || '';

    this.logger.log(`Incoming: ${method} ${originalUrl} - IP: ${ip} - UA: ${userAgent}`);

    next();
  }
}
