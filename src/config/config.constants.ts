/**
 * Configuration Constants
 * ========================
 * String constants for environment variable keys.
 *
 * WHY use constants instead of raw strings?
 * - Prevents typos: configService.get(DB_HOST) vs configService.get('DB_HSOT')
 * - Enables IDE autocomplete and refactoring
 * - Single source of truth for config key names
 */

// Application
export const NODE_ENV = 'NODE_ENV';
export const APP_PORT = 'APP_PORT';
export const APP_NAME = 'APP_NAME';

// Database
export const DB_HOST = 'DB_HOST';
export const DB_PORT = 'DB_PORT';
export const DB_USERNAME = 'DB_USERNAME';
export const DB_PASSWORD = 'DB_PASSWORD';
export const DB_DATABASE = 'DB_DATABASE';

// JWT
export const JWT_SECRET = 'JWT_SECRET';
export const JWT_EXPIRATION = 'JWT_EXPIRATION';
export const JWT_REFRESH_SECRET = 'JWT_REFRESH_SECRET';
export const JWT_REFRESH_EXPIRATION = 'JWT_REFRESH_EXPIRATION';

// Mail
export const MAIL_HOST = 'MAIL_HOST';
export const MAIL_PORT = 'MAIL_PORT';
export const MAIL_USER = 'MAIL_USER';
export const MAIL_PASSWORD = 'MAIL_PASSWORD';
export const MAIL_FROM = 'MAIL_FROM';

// CORS
export const CORS_ORIGIN = 'CORS_ORIGIN';
