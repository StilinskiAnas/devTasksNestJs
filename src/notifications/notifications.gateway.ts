/**
 * Notifications WebSocket Gateway
 * ==================================
 * Real-time notification delivery using WebSockets (Socket.IO).
 *
 * KEY CONCEPT: WebSocket Gateways in NestJS
 * ──────────────────────────────────────────
 * A gateway is the NestJS equivalent of a WebSocket server.
 * It handles WebSocket connections, events, and rooms.
 *
 * @WebSocketGateway() creates a Socket.IO server that listens
 * alongside the HTTP server. Clients connect using the Socket.IO client library.
 *
 * KEY CONCEPT: Rooms
 * Socket.IO rooms allow you to group connections. Here we create a room
 * for each user (using their user ID). When we want to send a notification
 * to a specific user, we emit to their room.
 *
 * KEY CONCEPT: WebSocket Lifecycle
 * - handleConnection(): Called when a client connects
 * - handleDisconnect(): Called when a client disconnects
 * - @SubscribeMessage('event'): Listens for specific events from clients
 *
 * KEY CONCEPT: JWT Authentication for WebSockets
 * Unlike HTTP requests, WebSockets don't have headers on each message.
 * Authentication happens during the HANDSHAKE (connection phase).
 * The client sends the JWT token as a query parameter or in the auth object.
 * We validate it in handleConnection() and reject invalid connections.
 */
import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Logger } from '@nestjs/common';
import { Server, Socket } from 'socket.io';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';

@WebSocketGateway({
  // CORS configuration for WebSocket connections
  cors: {
    origin: '*', // In production, restrict to your frontend domain
  },
  // Namespace: clients connect to ws://localhost:3000/notifications
  namespace: 'notifications',
})
export class NotificationsGateway implements OnGatewayConnection, OnGatewayDisconnect {
  private readonly logger = new Logger(NotificationsGateway.name);

  /**
   * @WebSocketServer() injects the Socket.IO Server instance.
   * Use it to emit events to specific rooms or all connected clients.
   */
  @WebSocketServer()
  server: Server;

  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  /**
   * Handle new WebSocket connections.
   * Validates the JWT token from the handshake and joins the user's room.
   */
  async handleConnection(client: Socket) {
    try {
      // Extract JWT from the handshake auth or query parameters
      const token = client.handshake.auth?.token || client.handshake.query?.token;

      if (!token) {
        this.logger.warn('WebSocket connection rejected: No token provided');
        client.disconnect();
        return;
      }

      // Verify the JWT token
      const payload = this.jwtService.verify(token as string, {
        secret: this.configService.get<string>('JWT_SECRET'),
      });

      // Store user info on the socket for later use
      client.data.userId = payload.sub;
      client.data.email = payload.email;

      // Join the user's personal room
      // This allows us to send notifications to specific users
      client.join(`user:${payload.sub}`);

      this.logger.log(`Client connected: ${client.id} (User: ${payload.email})`);
    } catch (error) {
      this.logger.warn(`WebSocket connection rejected: Invalid token`);
      client.disconnect();
    }
  }

  /**
   * Handle WebSocket disconnections.
   */
  handleDisconnect(client: Socket) {
    this.logger.log(`Client disconnected: ${client.id}`);
  }

  /**
   * Handle client-side "markAsRead" events.
   * Clients can emit this event when they've seen a notification.
   */
  @SubscribeMessage('markAsRead')
  handleMarkAsRead(@ConnectedSocket() client: Socket) {
    this.logger.log(`User ${client.data.userId} marked notifications as read`);
    return { event: 'markAsRead', data: { success: true } };
  }

  /**
   * Send a notification to a specific user via their room.
   * Called by NotificationsService when a new notification is created.
   */
  sendNotificationToUser(userId: string, notification: unknown) {
    this.server.to(`user:${userId}`).emit('notification', notification);
    this.logger.log(`Notification sent to user: ${userId}`);
  }

  /**
   * Send a notification to all connected clients.
   * Useful for system-wide announcements.
   */
  broadcastNotification(notification: unknown) {
    this.server.emit('notification', notification);
  }
}
