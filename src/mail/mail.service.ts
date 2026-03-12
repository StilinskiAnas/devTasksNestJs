/**
 * Mail Service
 * =============
 * Handles sending transactional emails (verification, assignment notifications).
 *
 * KEY CONCEPT: Lifecycle Hooks
 * NestJS provides lifecycle hooks that run at specific points:
 * - OnModuleInit: Runs after the module's dependencies are resolved
 * - OnModuleDestroy: Runs when the module is being destroyed
 * - OnApplicationBootstrap: Runs after all modules are initialized
 * - OnApplicationShutdown: Runs during graceful shutdown
 *
 * We use OnModuleInit to create the Nodemailer transporter after
 * ConfigService is available through dependency injection.
 *
 * KEY CONCEPT: @Injectable()
 * The @Injectable() decorator marks a class as a provider that can be
 * managed by the NestJS dependency injection system. Any class that
 * needs to be injected into other classes MUST have this decorator.
 */
import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import { SendMailOptions } from './mail.interfaces';

@Injectable()
export class MailService implements OnModuleInit {
  private readonly logger = new Logger(MailService.name);
  private transporter: nodemailer.Transporter;

  /**
   * Dependency Injection via Constructor
   * ConfigService is injected automatically by the NestJS IoC container
   * because ConfigModule is registered globally.
   */
  constructor(private readonly configService: ConfigService) {}

  /**
   * OnModuleInit lifecycle hook
   * Runs after the module's dependencies are resolved.
   * Perfect for initialization that depends on injected services.
   */
  onModuleInit() {
    this.transporter = nodemailer.createTransport({
      host: this.configService.get<string>('MAIL_HOST'),
      port: this.configService.get<number>('MAIL_PORT'),
      auth: {
        user: this.configService.get<string>('MAIL_USER'),
        pass: this.configService.get<string>('MAIL_PASSWORD'),
      },
    });

    this.logger.log('Mail transporter initialized');
  }

  /**
   * Send an email using the configured transporter.
   * In development with Ethereal, emails are captured at https://ethereal.email/
   */
  async sendMail(options: SendMailOptions): Promise<void> {
    try {
      const info = await this.transporter.sendMail({
        from: this.configService.get<string>('MAIL_FROM'),
        to: options.to,
        subject: options.subject,
        html: options.html,
        text: options.text,
      });
      this.logger.log(`Email sent to ${options.to}: ${info.messageId}`);
    } catch (error) {
      this.logger.error(
        `Failed to send email to ${options.to}`,
        error instanceof Error ? error.stack : String(error),
      );
      // Don't throw — email failures shouldn't break the main flow
    }
  }

  /**
   * Send a verification email to a newly registered user.
   */
  async sendVerificationEmail(email: string, token: string): Promise<void> {
    const verificationUrl = `http://localhost:3000/api/auth/verify-email?token=${token}`;
    await this.sendMail({
      to: email,
      subject: 'Verify your DevTasks account',
      html: `
        <h1>Welcome to DevTasks!</h1>
        <p>Please click the link below to verify your email address:</p>
        <a href="${verificationUrl}">Verify Email</a>
        <p>This link will expire in 24 hours.</p>
      `,
      text: `Welcome to DevTasks! Verify your email: ${verificationUrl}`,
    });
  }

  /**
   * Notify a user that they've been assigned a task.
   */
  async sendTaskAssignmentEmail(
    email: string,
    taskTitle: string,
    assignedBy: string,
  ): Promise<void> {
    await this.sendMail({
      to: email,
      subject: `You've been assigned a task: ${taskTitle}`,
      html: `
        <h1>New Task Assignment</h1>
        <p><strong>${assignedBy}</strong> assigned you a task:</p>
        <h2>${taskTitle}</h2>
        <p>Log in to DevTasks to view the details.</p>
      `,
      text: `${assignedBy} assigned you a task: ${taskTitle}`,
    });
  }
}
