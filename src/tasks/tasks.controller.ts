/**
 * Tasks Controller
 * ==================
 * Full CRUD + filtering + assignment endpoints for tasks.
 *
 * KEY CONCEPT: Route Handler Decorators
 * Each method uses multiple decorators:
 * - @Get/@Post/@Patch/@Delete -- HTTP method
 * - @ApiOperation -- Swagger description
 * - @ApiResponse -- Swagger response documentation
 * - @ApiBearerAuth -- Swagger auth requirement
 */
import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  ParseUUIDPipe,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { TasksService } from './tasks.service';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { FilterTasksDto } from './dto/filter-tasks.dto';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { ActiveUser } from '../common/interfaces/active-user.interface';

@ApiTags('Tasks')
@ApiBearerAuth('access-token')
@Controller('tasks')
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new task' })
  @ApiResponse({ status: 201, description: 'Task created successfully' })
  create(@Body() createTaskDto: CreateTaskDto, @CurrentUser() user: ActiveUser) {
    return this.tasksService.create(createTaskDto, user.id);
  }

  /**
   * List tasks with filtering, searching, sorting, and pagination.
   *
   * Example queries:
   * - GET /api/tasks?status=todo&priority=high
   * - GET /api/tasks?search=authentication&page=1&limit=10
   * - GET /api/tasks?assigneeId=uuid&sortBy=dueDate&sortOrder=ASC
   * - GET /api/tasks?dueDateFrom=2024-01-01&dueDateTo=2024-12-31
   * - GET /api/tasks?tagIds=uuid1,uuid2
   */
  @Get()
  @ApiOperation({ summary: 'List tasks with filters, search, and pagination' })
  @ApiResponse({ status: 200, description: 'Returns paginated tasks' })
  findAll(@Query() filterDto: FilterTasksDto) {
    return this.tasksService.findAll(filterDto);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get task by ID' })
  @ApiResponse({ status: 200, description: 'Returns the task with all relations' })
  @ApiResponse({ status: 404, description: 'Task not found' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.tasksService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a task' })
  @ApiResponse({ status: 200, description: 'Task updated successfully' })
  @ApiResponse({ status: 404, description: 'Task not found' })
  update(@Param('id', ParseUUIDPipe) id: string, @Body() updateTaskDto: UpdateTaskDto) {
    return this.tasksService.update(id, updateTaskDto);
  }

  /**
   * Assign a task to a user.
   * Separate endpoint for task assignment (common workflow action).
   */
  @Patch(':id/assign')
  @ApiOperation({ summary: 'Assign a task to a user' })
  @ApiResponse({ status: 200, description: 'Task assigned successfully' })
  @ApiResponse({ status: 404, description: 'Task or user not found' })
  assign(
    @Param('id', ParseUUIDPipe) id: string,
    @Body('assigneeId', ParseUUIDPipe) assigneeId: string,
  ) {
    return this.tasksService.assignTask(id, assigneeId);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Soft-delete a task' })
  @ApiResponse({ status: 200, description: 'Task deleted successfully' })
  @ApiResponse({ status: 404, description: 'Task not found' })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.tasksService.remove(id);
  }
}
