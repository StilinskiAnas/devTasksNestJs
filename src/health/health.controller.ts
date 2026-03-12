/**
 * Health Controller
 * ==================
 * Provides health check endpoints for monitoring and load balancers.
 *
 * KEY CONCEPT: @nestjs/terminus Health Checks
 * The terminus package provides pre-built health indicators:
 * - TypeOrmHealthIndicator: Checks database connectivity
 * - MemoryHealthIndicator: Checks memory usage thresholds
 * - HttpHealthIndicator: Checks external HTTP services
 * - DiskHealthIndicator: Checks disk space
 *
 * Health checks are essential for:
 * - Kubernetes liveness/readiness probes
 * - Load balancer health checks
 * - Monitoring dashboards
 *
 * The @Public() decorator bypasses JWT authentication so monitoring
 * tools can access this endpoint without credentials.
 */
import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import {
  HealthCheck,
  HealthCheckService,
  TypeOrmHealthIndicator,
  MemoryHealthIndicator,
} from '@nestjs/terminus';
import { Public } from '../common/decorators/public.decorator';

@ApiTags('Health')
@Controller('health')
export class HealthController {
  constructor(
    private health: HealthCheckService,
    private db: TypeOrmHealthIndicator,
    private memory: MemoryHealthIndicator,
  ) {}

  /**
   * Main health check endpoint.
   * Returns status of all health indicators.
   *
   * @HealthCheck() is a Swagger decorator that documents the response format.
   */
  @Get()
  @Public()
  @HealthCheck()
  @ApiOperation({ summary: 'Check application health' })
  check() {
    return this.health.check([
      // Check database connectivity by running a simple query
      () => this.db.pingCheck('database'),

      // Check that heap memory usage is below 200MB
      // This helps detect memory leaks before they crash the app
      () => this.memory.checkHeap('memory_heap', 200 * 1024 * 1024),

      // Check that RSS (Resident Set Size) is below 300MB
      () => this.memory.checkRSS('memory_rss', 300 * 1024 * 1024),
    ]);
  }
}
