/**
 * Analytics Controller
 * ======================
 * Dashboard and reporting endpoints.
 * Restricted to ADMIN and MANAGER roles.
 */
import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { AnalyticsService } from './analytics.service';
import { Roles } from '../common/decorators/roles.decorator';
import { UserRole } from '../common/enums/user-role.enum';

@ApiTags('Analytics')
@ApiBearerAuth('access-token')
@Roles(UserRole.ADMIN, UserRole.MANAGER)
@Controller('analytics')
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  /**
   * Get dashboard overview with all key metrics.
   */
  @Get('dashboard')
  @ApiOperation({ summary: 'Get dashboard overview' })
  @ApiResponse({ status: 200, description: 'Returns dashboard metrics' })
  getDashboard() {
    return this.analyticsService.getDashboard();
  }

  @Get('by-status')
  @ApiOperation({ summary: 'Get task count by status' })
  getByStatus() {
    return this.analyticsService.getTasksByStatus();
  }

  @Get('by-priority')
  @ApiOperation({ summary: 'Get task count by priority' })
  getByPriority() {
    return this.analyticsService.getTasksByPriority();
  }

  @Get('by-category')
  @ApiOperation({ summary: 'Get task count by category' })
  getByCategory() {
    return this.analyticsService.getTasksByCategory();
  }

  @Get('user-productivity')
  @ApiOperation({ summary: 'Get user productivity metrics' })
  getUserProductivity() {
    return this.analyticsService.getUserProductivity();
  }

  @Get('trends')
  @ApiOperation({ summary: 'Get task creation and completion trends' })
  @ApiQuery({
    name: 'period',
    required: false,
    enum: ['day', 'week', 'month'],
    description: 'Time period for grouping',
  })
  getTrends(@Query('period') period: 'day' | 'week' | 'month' = 'week') {
    return this.analyticsService.getTaskTrends(period);
  }
}
