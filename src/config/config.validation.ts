/**
 * Configuration Validation Schema (Joi)
 * =======================================
 * Defines the expected shape and constraints of all environment variables.
 *
 * KEY CONCEPT: Fail-Fast Validation
 * Joi validates ALL env vars when the app starts. If any required variable
 * is missing or has an invalid format, the app crashes immediately with
 * a descriptive error — much better than a cryptic runtime error later!
 *
 * Joi is a powerful schema validation library that supports:
 * - Type checking (string, number, boolean)
 * - Default values
 * - Allowed values (enums)
 * - Custom error messages
 * - Conditional validation
 */

import * as Joi from 'joi';

export const configValidationSchema = Joi.object({
  // ── Application ─────────────────────────────────────────
  NODE_ENV: Joi.string().valid('development', 'production', 'test').default('development'),
  APP_PORT: Joi.number().default(3000),
  APP_NAME: Joi.string().default('DevTasks API'),

  // ── Database ────────────────────────────────────────────
  DB_HOST: Joi.string().default('localhost'),
  DB_PORT: Joi.number().default(5432),
  DB_USERNAME: Joi.string().default('devtasks'),
  DB_PASSWORD: Joi.string().default('devtasks_password'),
  DB_DATABASE: Joi.string().default('devtasks_db'),

  // ── JWT ─────────────────────────────────────────────────
  JWT_SECRET: Joi.string().default('default-jwt-secret-change-in-production'),
  JWT_EXPIRATION: Joi.string().default('15m'),
  JWT_REFRESH_SECRET: Joi.string().default('default-refresh-secret-change-in-production'),
  JWT_REFRESH_EXPIRATION: Joi.string().default('7d'),

  // ── Mail ────────────────────────────────────────────────
  MAIL_HOST: Joi.string().default('smtp.ethereal.email'),
  MAIL_PORT: Joi.number().default(587),
  MAIL_USER: Joi.string().allow('').default(''),
  MAIL_PASSWORD: Joi.string().allow('').default(''),
  MAIL_FROM: Joi.string().default('DevTasks <noreply@devtasks.com>'),

  // ── CORS ────────────────────────────────────────────────
  CORS_ORIGIN: Joi.string().default('http://localhost:3001'),
});
