/**
 * Health Module
 * ==============
 * Registers the terminus health check indicators and controller.
 *
 * @nestjs/terminus is the official NestJS package for health checks.
 * TerminusModule provides the HealthCheckService and various indicators.
 */
import { Module } from '@nestjs/common';
import { TerminusModule } from '@nestjs/terminus';
import { HealthController } from './health.controller';

@Module({
  imports: [TerminusModule],
  controllers: [HealthController],
})
export class HealthModule {}
