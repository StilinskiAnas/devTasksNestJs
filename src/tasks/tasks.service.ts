/**
 * Tasks Service
 * ================
 * The most complex service in the application -- demonstrates advanced
 * TypeORM patterns including QueryBuilder, complex filtering, relations,
 * and transactions.
 *
 * KEY CONCEPT: QueryBuilder for Complex Queries
 * ----------------------------------------------
 * While simple CRUD uses repository methods (find, findOne, save),
 * complex queries need the QueryBuilder:
 *
 * repository.createQueryBuilder('alias')
 *   .leftJoinAndSelect('alias.relation', 'relationAlias')  // JOIN with SELECT
 *   .where('alias.column = :param', { param: value })      // WHERE clause
 *   .andWhere('alias.column ILIKE :search', { search })    // AND + ILIKE (case-insensitive)
 *   .orderBy('alias.column', 'DESC')                       // ORDER BY
 *   .skip(offset)                                          // OFFSET (pagination)
 *   .take(limit)                                           // LIMIT (pagination)
 *   .getManyAndCount()                                     // Execute + count total
 *
 * This gives you full control over the SQL while keeping type safety.
 */
import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Task } from './entities/task.entity';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { FilterTasksDto } from './dto/filter-tasks.dto';
import { PaginatedResponse } from '../common/dto/paginated-response.dto';
import { UsersService } from '../users/users.service';
import { CategoriesService } from '../categories/categories.service';
import { TagsService } from '../tags/tags.service';

@Injectable()
export class TasksService {
  private readonly logger = new Logger(TasksService.name);

  constructor(
    @InjectRepository(Task)
    private readonly tasksRepository: Repository<Task>,
    private readonly usersService: UsersService,
    private readonly categoriesService: CategoriesService,
    private readonly tagsService: TagsService,
  ) {}

  /**
   * Create a new task with relations.
   * Validates that categoryId, assigneeId, and tagIds reference existing entities.
   */
  async create(createTaskDto: CreateTaskDto, creatorId: string): Promise<Task> {
    const { categoryId, assigneeId, tagIds, ...taskData } = createTaskDto;

    // Build the task entity
    const task = this.tasksRepository.create({
      ...taskData,
      creatorId,
    });

    // Validate and set category if provided
    if (categoryId) {
      await this.categoriesService.findOne(categoryId); // Throws if not found
      task.categoryId = categoryId;
    }

    // Validate and set assignee if provided
    if (assigneeId) {
      await this.usersService.findOne(assigneeId); // Throws if not found
      task.assigneeId = assigneeId;
    }

    // Load and set tags if provided
    if (tagIds && tagIds.length > 0) {
      task.tags = await this.tagsService.findByIds(tagIds);
    }

    const savedTask = await this.tasksRepository.save(task);
    this.logger.log(`Task created: ${savedTask.id} by user ${creatorId}`);

    // Re-fetch with all relations loaded
    return this.findOne(savedTask.id);
  }

  /**
   * Find all tasks with complex filtering, searching, sorting, and pagination.
   *
   * This is the most complex query in the application and demonstrates
   * the full power of TypeORM's QueryBuilder.
   */
  async findAll(filterDto: FilterTasksDto): Promise<PaginatedResponse<Task>> {
    const {
      page,
      limit,
      status,
      priority,
      assigneeId,
      categoryId,
      search,
      dueDateFrom,
      dueDateTo,
      sortBy,
      sortOrder,
      tagIds,
    } = filterDto;

    const currentPage = page || 1;
    const currentLimit = limit || 10;
    const skip = (currentPage - 1) * currentLimit;

    // Start building the query
    const queryBuilder = this.tasksRepository
      .createQueryBuilder('task')
      // LEFT JOIN: Load relations even if they're null
      // (e.g., a task with no assignee should still appear in results)
      .leftJoinAndSelect('task.creator', 'creator')
      .leftJoinAndSelect('task.assignee', 'assignee')
      .leftJoinAndSelect('task.category', 'category')
      .leftJoinAndSelect('task.tags', 'tag');

    // -- Apply Filters -------------------------------------------

    if (status) {
      queryBuilder.andWhere('task.status = :status', { status });
    }

    if (priority) {
      queryBuilder.andWhere('task.priority = :priority', { priority });
    }

    if (assigneeId) {
      queryBuilder.andWhere('task.assigneeId = :assigneeId', { assigneeId });
    }

    if (categoryId) {
      queryBuilder.andWhere('task.categoryId = :categoryId', { categoryId });
    }

    // -- Search --------------------------------------------------
    // ILIKE: Case-insensitive LIKE (PostgreSQL-specific)
    // The % wildcards match any characters before/after the search term
    if (search) {
      queryBuilder.andWhere('(task.title ILIKE :search OR task.description ILIKE :search)', {
        search: `%${search}%`,
      });
    }

    // -- Date Range Filter ---------------------------------------
    if (dueDateFrom) {
      queryBuilder.andWhere('task.dueDate >= :dueDateFrom', { dueDateFrom });
    }
    if (dueDateTo) {
      queryBuilder.andWhere('task.dueDate <= :dueDateTo', { dueDateTo });
    }

    // -- Tag Filter ----------------------------------------------
    // Use a subquery to find tasks that have ALL specified tags
    if (tagIds && tagIds.length > 0) {
      queryBuilder.andWhere((qb) => {
        const subQuery = qb
          .subQuery()
          .select('taskTag.task_id')
          .from('task_tags', 'taskTag')
          .where('taskTag.tag_id IN (:...tagIds)')
          .groupBy('taskTag.task_id')
          .having('COUNT(DISTINCT taskTag.tag_id) = :tagCount')
          .getQuery();
        return `task.id IN ${subQuery}`;
      });
      queryBuilder.setParameters({ tagIds, tagCount: tagIds.length });
    }

    // -- Sorting -------------------------------------------------
    const validSortColumns: Record<string, string> = {
      createdAt: 'task.createdAt',
      updatedAt: 'task.updatedAt',
      dueDate: 'task.dueDate',
      priority: 'task.priority',
      status: 'task.status',
      title: 'task.title',
    };

    const sortColumn = validSortColumns[sortBy || 'createdAt'] || 'task.createdAt';
    queryBuilder.orderBy(sortColumn, sortOrder || 'DESC');

    // -- Pagination ----------------------------------------------
    queryBuilder.skip(skip).take(currentLimit);

    // Execute the query and get both results and total count
    const [tasks, total] = await queryBuilder.getManyAndCount();

    return new PaginatedResponse(tasks, total, currentPage, currentLimit);
  }

  /**
   * Find a single task by ID with all relations loaded.
   */
  async findOne(id: string): Promise<Task> {
    const task = await this.tasksRepository.findOne({
      where: { id },
      relations: ['creator', 'assignee', 'category', 'tags'],
    });

    if (!task) {
      throw new NotFoundException(`Task with ID "${id}" not found`);
    }

    return task;
  }

  /**
   * Update a task. Handles relation updates (category, assignee, tags).
   */
  async update(id: string, updateTaskDto: UpdateTaskDto): Promise<Task> {
    const task = await this.findOne(id);
    const { categoryId, assigneeId, tagIds, ...taskData } = updateTaskDto;

    // Update basic fields
    Object.assign(task, taskData);

    // Update category if provided
    if (categoryId !== undefined) {
      if (categoryId) {
        await this.categoriesService.findOne(categoryId);
        task.categoryId = categoryId;
      } else {
        task.categoryId = null as unknown as string;
      }
    }

    // Update assignee if provided
    if (assigneeId !== undefined) {
      if (assigneeId) {
        await this.usersService.findOne(assigneeId);
        task.assigneeId = assigneeId;
      } else {
        task.assigneeId = null as unknown as string;
      }
    }

    // Update tags if provided
    if (tagIds !== undefined) {
      task.tags = tagIds.length > 0 ? await this.tagsService.findByIds(tagIds) : [];
    }

    await this.tasksRepository.save(task);
    return this.findOne(id);
  }

  /**
   * Assign a task to a user.
   */
  async assignTask(taskId: string, assigneeId: string): Promise<Task> {
    const task = await this.findOne(taskId);
    await this.usersService.findOne(assigneeId); // Validate user exists
    task.assigneeId = assigneeId;
    await this.tasksRepository.save(task);
    return this.findOne(taskId);
  }

  /**
   * Soft-delete a task.
   */
  async remove(id: string): Promise<void> {
    const task = await this.findOne(id);
    await this.tasksRepository.softRemove(task);
    this.logger.log(`Task soft-deleted: ${id}`);
  }
}
