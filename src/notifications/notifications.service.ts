/**
 * Notifications Service
 * =======================
 * Manages notification CRUD and real-time delivery via WebSocket.
 *
 * KEY CONCEPT: Service + Gateway Integration
 * The service creates notifications in the database AND pushes them
 * to connected clients via the WebSocket gateway. This dual delivery
 * ensures notifications are:
 * 1. Persisted (can be retrieved later if the user was offline)
 * 2. Real-time (instant if the user is connected)
 */
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Notification } from './entities/notification.entity';
import { NotificationsGateway } from './notifications.gateway';
import { NotificationType } from './notification-type.enum';

interface CreateNotificationDto {
  type: NotificationType;
  message: string;
  userId: string;
  taskId?: string;
}

@Injectable()
export class NotificationsService {
  constructor(
    @InjectRepository(Notification)
    private readonly notificationsRepository: Repository<Notification>,
    private readonly notificationsGateway: NotificationsGateway,
  ) {}

  /**
   * Create a notification and push it via WebSocket.
   */
  async create(dto: CreateNotificationDto): Promise<Notification> {
    const notification = this.notificationsRepository.create(dto);
    const saved = await this.notificationsRepository.save(notification);

    // Push real-time notification via WebSocket
    this.notificationsGateway.sendNotificationToUser(dto.userId, saved);

    return saved;
  }

  /**
   * Get all notifications for a user (newest first).
   */
  async findAllByUser(userId: string): Promise<Notification[]> {
    return this.notificationsRepository.find({
      where: { userId },
      order: { createdAt: 'DESC' },
      take: 50, // Limit to last 50 notifications
    });
  }

  /**
   * Get the count of unread notifications for a user.
   */
  async getUnreadCount(userId: string): Promise<number> {
    return this.notificationsRepository.count({
      where: { userId, isRead: false },
    });
  }

  /**
   * Mark a single notification as read.
   */
  async markAsRead(userId: string, notificationId: string): Promise<Notification> {
    const notification = await this.notificationsRepository.findOne({
      where: { id: notificationId, userId },
    });

    if (!notification) {
      throw new NotFoundException('Notification not found');
    }

    notification.isRead = true;
    return this.notificationsRepository.save(notification);
  }

  /**
   * Mark all notifications as read for a user.
   */
  async markAllAsRead(userId: string): Promise<void> {
    await this.notificationsRepository.update({ userId, isRead: false }, { isRead: true });
  }
}
