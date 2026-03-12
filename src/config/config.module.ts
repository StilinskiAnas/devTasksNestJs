/**
 * Configuration Module
 * =====================
 * Wraps @nestjs/config's ConfigModule with custom validation.
 *
 * KEY CONCEPT: ConfigModule
 * NestJS provides @nestjs/config for managing environment variables.
 * - isGlobal: true makes ConfigService available everywhere without importing
 * - validationSchema: Uses Joi to validate env vars at startup (fail-fast!)
 * - envFilePath: Path to .env file (defaults to project root)
 *
 * WHY validate env vars?
 * Without validation, a missing DB_HOST would only cause an error when
 * the first database query runs — possibly minutes after startup.
 * With Joi validation, the app fails immediately with a clear error message.
 */

import { Module } from '@nestjs/common';
import { ConfigModule as NestConfigModule } from '@nestjs/config';
import { configValidationSchema } from './config.validation';

@Module({
  imports: [
    NestConfigModule.forRoot({
      // isGlobal: Makes ConfigService injectable in any module without importing ConfigModule
      isGlobal: true,
      // Load and validate environment variables at startup
      validationSchema: configValidationSchema,
      // Validation options
      validationOptions: {
        // allowUnknown: Allow env vars not defined in the schema (system vars, etc.)
        allowUnknown: true,
        // abortEarly: false shows ALL validation errors, not just the first one
        abortEarly: false,
      },
      // Expand variables: allows ${VAR} syntax in .env files
      expandVariables: true,
    }),
  ],
})
export class ConfigModule {}
