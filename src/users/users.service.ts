/**
 * Users Service
 * ===============
 * Handles all user-related business logic and database operations.
 *
 * KEY CONCEPT: Services in NestJS
 * ─────────────────────────────────
 * Services contain the business logic of your application. They are
 * @Injectable() providers that can be injected into controllers,
 * other services, guards, etc.
 *
 * The separation of concerns is:
 * - Controller: Handles HTTP request/response, delegates to service
 * - Service: Contains business logic, interacts with database
 * - Repository: TypeORM's abstraction over database operations
 *
 * KEY CONCEPT: @InjectRepository()
 * TypeORM repositories are injected using @InjectRepository(Entity).
 * The repository provides methods like find(), findOne(), save(), remove(), etc.
 * You must register the entity with TypeOrmModule.forFeature([Entity]) in the module.
 *
 * KEY CONCEPT: QueryBuilder
 * For complex queries (joins, subqueries, aggregations), TypeORM's QueryBuilder
 * provides a fluent API. It's more powerful than the simple repository methods.
 */
import { Injectable, NotFoundException, ConflictException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './entities/user.entity';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto';
import { PaginatedResponse } from '../common/dto/paginated-response.dto';

@Injectable()
export class UsersService {
  private readonly logger = new Logger(UsersService.name);

  constructor(
    /**
     * @InjectRepository() injects the TypeORM repository for the User entity.
     * The Repository<User> provides type-safe methods for database operations.
     */
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,
  ) {}

  /**
   * Create a new user.
   * The @BeforeInsert() hook on the User entity will hash the password automatically.
   */
  async create(createUserDto: CreateUserDto): Promise<User> {
    // Check for duplicate email
    const existingUser = await this.usersRepository.findOne({
      where: { email: createUserDto.email },
    });

    if (existingUser) {
      throw new ConflictException('A user with this email already exists');
    }

    // repository.create() creates a new entity instance (does NOT save to DB)
    // repository.save() persists the entity to the database
    const user = this.usersRepository.create(createUserDto);
    const savedUser = await this.usersRepository.save(user);

    this.logger.log(`User created: ${savedUser.id} (${savedUser.email})`);
    return savedUser;
  }

  /**
   * Find all users with pagination using QueryBuilder.
   *
   * QueryBuilder provides more control than simple find():
   * - Select specific columns
   * - Add complex WHERE conditions
   * - Join relations
   * - Order and paginate results
   */
  async findAll(paginationQuery: PaginationQueryDto): Promise<PaginatedResponse<User>> {
    const currentPage = paginationQuery.page || 1;
    const currentLimit = paginationQuery.limit || 10;
    const skip = (currentPage - 1) * currentLimit;

    // createQueryBuilder('alias') starts building a SQL query
    // 'user' is the alias used to reference the users table in the query
    const [users, total] = await this.usersRepository
      .createQueryBuilder('user')
      .orderBy('user.createdAt', 'DESC')
      .skip(skip) // OFFSET for pagination
      .take(currentLimit) // LIMIT for pagination
      .getManyAndCount(); // Returns [entities[], totalCount]

    return new PaginatedResponse(users, total, currentPage, currentLimit);
  }

  /**
   * Find a single user by ID.
   * Throws NotFoundException if the user doesn't exist.
   */
  async findOne(id: string): Promise<User> {
    const user = await this.usersRepository.findOne({
      where: { id },
    });

    if (!user) {
      throw new NotFoundException(`User with ID "${id}" not found`);
    }

    return user;
  }

  /**
   * Find a user by email (used for authentication).
   * Returns null if not found (no exception thrown).
   */
  async findByEmail(email: string): Promise<User | null> {
    return this.usersRepository.findOne({
      where: { email },
    });
  }

  /**
   * Update user data.
   * preload() creates a new entity with the given ID + partial data,
   * then save() merges it with the existing record.
   */
  async update(id: string, updateUserDto: UpdateUserDto): Promise<User> {
    // preload() loads the entity from DB and applies the partial update
    // If the entity doesn't exist, it returns undefined
    const user = await this.usersRepository.preload({
      id,
      ...updateUserDto,
    });

    if (!user) {
      throw new NotFoundException(`User with ID "${id}" not found`);
    }

    return this.usersRepository.save(user);
  }

  /**
   * Soft-delete a user.
   * softRemove() sets the deletedAt column instead of deleting the row.
   * The user can be restored later with repository.recover().
   */
  async remove(id: string): Promise<void> {
    const user = await this.findOne(id);
    await this.usersRepository.softRemove(user);
    this.logger.log(`User soft-deleted: ${id}`);
  }

  /**
   * Mark a user's email as verified.
   */
  async verifyEmail(userId: string): Promise<void> {
    await this.usersRepository.update(userId, {
      isEmailVerified: true,
      emailVerificationToken: null as unknown as string,
    });
  }

  /**
   * Save a user entity directly (used by auth service for token updates).
   */
  async save(user: User): Promise<User> {
    return this.usersRepository.save(user);
  }
}
