/**
 * Tasks Module
 * ==============
 * The core feature module -- imports multiple other modules for relations.
 *
 * KEY CONCEPT: Module Dependencies
 * TasksModule needs to validate and load related entities (User, Category, Tag).
 * It imports UsersModule, CategoriesModule, and TagsModule to access their services.
 * This is why those modules export their services.
 *
 * TypeOrmModule.forFeature registers the Task entity repository,
 * plus Category and Tag for direct repository access if needed.
 */
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Task } from './entities/task.entity';
import { TasksService } from './tasks.service';
import { TasksController } from './tasks.controller';
import { UsersModule } from '../users/users.module';
import { CategoriesModule } from '../categories/categories.module';
import { TagsModule } from '../tags/tags.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Task]),
    UsersModule, // For validating assignee/creator
    CategoriesModule, // For validating category
    TagsModule, // For loading tags by IDs
  ],
  controllers: [TasksController],
  providers: [TasksService],
  exports: [TasksService],
})
export class TasksModule {}
