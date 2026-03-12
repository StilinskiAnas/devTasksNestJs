/**
 * Users Module
 * ==============
 * Encapsulates user-related functionality and exports UsersService.
 *
 * KEY CONCEPT: TypeOrmModule.forFeature()
 * While TypeOrmModule.forRoot() (in DatabaseModule) establishes the DB connection,
 * forFeature() registers specific entities for use within this module.
 *
 * This tells TypeORM to create a repository for the User entity,
 * which can then be injected using @InjectRepository(User).
 *
 * KEY CONCEPT: Module Exports
 * UsersService is exported because AuthModule needs it to:
 * - Look up users during login
 * - Create users during registration
 * - Validate JWT payloads
 */
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from './entities/user.entity';
import { UsersService } from './users.service';
import { UsersController } from './users.controller';

@Module({
  imports: [
    // Register User entity — creates Repository<User> for injection
    TypeOrmModule.forFeature([User]),
  ],
  controllers: [UsersController],
  providers: [UsersService],
  // Export UsersService so AuthModule can use it
  exports: [UsersService],
})
export class UsersModule {}
