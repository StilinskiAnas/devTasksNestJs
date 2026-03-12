/**
 * Activity Log Controller
 * =========================
 * Endpoints for viewing activity history.
 */
import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { ActivityLogService } from './activity-log.service';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { UserRole } from '../common/enums/user-role.enum';
import { ActiveUser } from '../common/interfaces/active-user.interface';

@ApiTags('Activity Log')
@ApiBearerAuth('access-token')
@Controller('activity-log')
export class ActivityLogController {
  constructor(private readonly activityLogService: ActivityLogService) {}

  /**
   * Get all activity logs (admin only).
   */
  @Get()
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'List all activity logs (admin only)' })
  @ApiResponse({ status: 200, description: 'Returns activity logs' })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'offset', required: false, type: Number })
  findAll(@Query('limit') limit?: number, @Query('offset') offset?: number) {
    return this.activityLogService.findAll(limit || 50, offset || 0);
  }

  /**
   * Get the current user's activity log.
   */
  @Get('me')
  @ApiOperation({ summary: 'Get my activity log' })
  @ApiResponse({ status: 200, description: 'Returns your activity logs' })
  findMyActivity(@CurrentUser() user: ActiveUser) {
    return this.activityLogService.findByUser(user.id);
  }

  /**
   * Get activity logs for a specific entity.
   */
  @Get('entity/:entityType/:entityId')
  @ApiOperation({ summary: 'Get activity logs for a specific entity' })
  @ApiResponse({ status: 200, description: 'Returns entity activity logs' })
  findByEntity(@Param('entityType') entityType: string, @Param('entityId') entityId: string) {
    return this.activityLogService.findByEntity(entityType, entityId);
  }
}
