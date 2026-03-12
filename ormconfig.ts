/**
 * TypeORM DataSource Configuration (for CLI)
 * ============================================
 * This file is used by the TypeORM CLI for running migrations.
 * It's separate from the NestJS TypeORM module configuration because:
 *
 * 1. The CLI needs a standalone DataSource instance (not wrapped in NestJS DI)
 * 2. The app uses TypeOrmModule.forRootAsync() with ConfigService (see database.module.ts)
 * 3. This file mirrors those settings for CLI compatibility
 *
 * Usage:
 *   npm run migration:generate -- src/database/migrations/MigrationName
 *   npm run migration:run
 *   npm run migration:revert
 */
import { DataSource } from 'typeorm';
import * as dotenv from 'dotenv';

// Load environment variables from .env file
dotenv.config();

export default new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT, 10) || 5432,
  username: process.env.DB_USERNAME || 'devtasks',
  password: process.env.DB_PASSWORD || 'devtasks_password',
  database: process.env.DB_DATABASE || 'devtasks_db',

  // Entity discovery: TypeORM scans these patterns to find @Entity() classes
  entities: ['src/**/*.entity.ts'],

  // Migration files location
  migrations: ['src/database/migrations/*.ts'],

  // NEVER use synchronize in production — use migrations instead!
  synchronize: false,
});
