/**
 * Tasks Service Unit Tests
 * ==========================
 * Tests for task CRUD operations and complex filtering.
 */
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { NotFoundException } from '@nestjs/common';
import { TasksService } from './tasks.service';
import { Task } from './entities/task.entity';
import { UsersService } from '../users/users.service';
import { CategoriesService } from '../categories/categories.service';
import { TagsService } from '../tags/tags.service';
import { TaskStatus } from '../common/enums/task-status.enum';
import { TaskPriority } from '../common/enums/task-priority.enum';

/* eslint-disable @typescript-eslint/no-explicit-any */

describe('TasksService', () => {
  let service: TasksService;
  let tasksRepository: any;
  let usersService: any;
  let categoriesService: any;
  let tagsService: any;

  const mockTask: Partial<Task> = {
    id: 'task-uuid-1',
    title: 'Test Task',
    description: 'Test Description',
    status: TaskStatus.TODO,
    priority: TaskPriority.MEDIUM,
    creatorId: 'user-uuid-1',
    tags: [],
  };

  // Mock QueryBuilder chain
  const mockQueryBuilder = {
    leftJoinAndSelect: jest.fn().mockReturnThis(),
    where: jest.fn().mockReturnThis(),
    andWhere: jest.fn().mockReturnThis(),
    orderBy: jest.fn().mockReturnThis(),
    skip: jest.fn().mockReturnThis(),
    take: jest.fn().mockReturnThis(),
    setParameters: jest.fn().mockReturnThis(),
    getManyAndCount: jest.fn().mockResolvedValue([[mockTask], 1]),
  };

  beforeEach(async () => {
    tasksRepository = {
      create: jest.fn().mockReturnValue(mockTask),
      save: jest.fn().mockResolvedValue(mockTask),
      findOne: jest.fn(),
      softRemove: jest.fn(),
      createQueryBuilder: jest.fn().mockReturnValue(mockQueryBuilder),
    };

    usersService = {
      findOne: jest.fn().mockResolvedValue({ id: 'user-uuid-1' }),
    };

    categoriesService = {
      findOne: jest.fn().mockResolvedValue({ id: 'cat-uuid-1' }),
    };

    tagsService = {
      findByIds: jest.fn().mockResolvedValue([]),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TasksService,
        { provide: getRepositoryToken(Task), useValue: tasksRepository },
        { provide: UsersService, useValue: usersService },
        { provide: CategoriesService, useValue: categoriesService },
        { provide: TagsService, useValue: tagsService },
      ],
    }).compile();

    service = module.get<TasksService>(TasksService);
  });

  describe('create', () => {
    it('should create a task', async () => {
      const createDto = {
        title: 'New Task',
        description: 'Description',
      };

      tasksRepository.findOne.mockResolvedValue(mockTask);

      await service.create(createDto, 'user-uuid-1');

      expect(tasksRepository.create).toHaveBeenCalled();
      expect(tasksRepository.save).toHaveBeenCalled();
    });

    it('should validate category exists when categoryId provided', async () => {
      const createDto = {
        title: 'New Task',
        categoryId: 'cat-uuid-1',
      };

      tasksRepository.findOne.mockResolvedValue(mockTask);

      await service.create(createDto, 'user-uuid-1');

      expect(categoriesService.findOne).toHaveBeenCalledWith('cat-uuid-1');
    });

    it('should validate assignee exists when assigneeId provided', async () => {
      const createDto = {
        title: 'New Task',
        assigneeId: 'user-uuid-2',
      };

      tasksRepository.findOne.mockResolvedValue(mockTask);

      await service.create(createDto, 'user-uuid-1');

      expect(usersService.findOne).toHaveBeenCalledWith('user-uuid-2');
    });
  });

  describe('findOne', () => {
    it('should return a task by ID', async () => {
      tasksRepository.findOne.mockResolvedValue(mockTask);

      const result = await service.findOne('task-uuid-1');

      expect(result).toEqual(mockTask);
    });

    it('should throw NotFoundException if task not found', async () => {
      tasksRepository.findOne.mockResolvedValue(null);

      await expect(service.findOne('nonexistent')).rejects.toThrow(NotFoundException);
    });
  });

  describe('findAll', () => {
    it('should return paginated tasks', async () => {
      const filterDto = { page: 1, limit: 10 };

      const result = await service.findAll(filterDto as any);

      expect(result.data).toEqual([mockTask]);
      expect(result.meta.totalItems).toBe(1);
    });
  });

  describe('remove', () => {
    it('should soft-delete a task', async () => {
      tasksRepository.findOne.mockResolvedValue(mockTask);

      await service.remove('task-uuid-1');

      expect(tasksRepository.softRemove).toHaveBeenCalledWith(mockTask);
    });
  });
});
