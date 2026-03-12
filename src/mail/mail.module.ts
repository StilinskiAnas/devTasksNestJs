/**
 * Mail Module
 * ============
 * Encapsulates email functionality and exports MailService for other modules.
 *
 * KEY CONCEPT: Module Exports
 * By listing MailService in the 'exports' array, any module that imports
 * MailModule can inject MailService into its providers. Without exporting,
 * MailService would only be available within MailModule itself.
 */
import { Module } from '@nestjs/common';
import { MailService } from './mail.service';

@Module({
  providers: [MailService],
  exports: [MailService],
})
export class MailModule {}
