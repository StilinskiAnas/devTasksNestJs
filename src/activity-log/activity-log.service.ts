/**
 * Activity Log Service
 * =====================
 * Records and queries activity logs.
 */
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ActivityLog } from './entities/activity-log.entity';

interface LogActivityDto {
  action: string;
  entityType: string;
  entityId: string;
  userId?: string;
  metadata?: Record<string, unknown>;
}

@Injectable()
export class ActivityLogService {
  constructor(
    @InjectRepository(ActivityLog)
    private readonly activityLogRepository: Repository<ActivityLog>,
  ) {}

  /**
   * Create a new activity log entry.
   */
  async log(dto: LogActivityDto): Promise<ActivityLog> {
    const log = this.activityLogRepository.create(dto);
    return this.activityLogRepository.save(log);
  }

  /**
   * Get all activity logs (admin only).
   */
  async findAll(limit = 50, offset = 0): Promise<ActivityLog[]> {
    return this.activityLogRepository.find({
      relations: ['user'],
      order: { createdAt: 'DESC' },
      take: limit,
      skip: offset,
    });
  }

  /**
   * Get activity logs for a specific user.
   */
  async findByUser(userId: string, limit = 50): Promise<ActivityLog[]> {
    return this.activityLogRepository.find({
      where: { userId },
      relations: ['user'],
      order: { createdAt: 'DESC' },
      take: limit,
    });
  }

  /**
   * Get activity logs for a specific entity.
   */
  async findByEntity(entityType: string, entityId: string): Promise<ActivityLog[]> {
    return this.activityLogRepository.find({
      where: { entityType, entityId },
      relations: ['user'],
      order: { createdAt: 'DESC' },
    });
  }
}
