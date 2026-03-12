/**
 * Users Controller
 * ==================
 * Handles HTTP requests for user management.
 *
 * KEY CONCEPT: Controllers in NestJS
 * ─────────────────────────────────────
 * Controllers handle incoming HTTP requests and return responses.
 * They use decorators to define routes, HTTP methods, and parameters.
 *
 * @Controller('users') — Sets the base route path (/api/users)
 * @Get(), @Post(), @Patch(), @Delete() — HTTP method decorators
 * @Param('id') — Extract route parameters
 * @Body() — Extract request body
 * @Query() — Extract query parameters
 *
 * Controllers should be thin — they delegate business logic to services.
 * Their responsibilities are:
 * 1. Parse and validate input (via pipes/DTOs)
 * 2. Call the appropriate service method
 * 3. Return the response
 *
 * KEY CONCEPT: @ApiBearerAuth()
 * Since JwtAuthGuard is registered globally, all routes require a JWT.
 * @ApiBearerAuth('access-token') tells Swagger UI to include the
 * Authorization header in requests, matching the auth config in main.ts.
 */
import { Controller, Get, Patch, Delete, Body, Param, Query, ParseUUIDPipe } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { UsersService } from './users.service';
import { UpdateUserDto } from './dto/update-user.dto';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { UserRole } from '../common/enums/user-role.enum';
import { ActiveUser } from '../common/interfaces/active-user.interface';

@ApiTags('Users')
@ApiBearerAuth('access-token')
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  /**
   * Get the current authenticated user's profile.
   * The @CurrentUser() decorator extracts the user from the JWT payload.
   */
  @Get('me')
  @ApiOperation({ summary: 'Get current user profile' })
  @ApiResponse({ status: 200, description: 'Returns the current user profile' })
  getProfile(@CurrentUser() user: ActiveUser) {
    return this.usersService.findOne(user.id);
  }

  /**
   * List all users (admin only).
   * @Roles() works with the RolesGuard to restrict access.
   */
  @Get()
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'List all users (admin only)' })
  @ApiResponse({ status: 200, description: 'Returns paginated list of users' })
  findAll(@Query() paginationQuery: PaginationQueryDto) {
    return this.usersService.findAll(paginationQuery);
  }

  /**
   * Get a specific user by ID (admin only).
   * ParseUUIDPipe validates that the :id parameter is a valid UUID.
   */
  @Get(':id')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Get user by ID (admin only)' })
  @ApiResponse({ status: 200, description: 'Returns the user' })
  @ApiResponse({ status: 404, description: 'User not found' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.usersService.findOne(id);
  }

  /**
   * Update the current user's profile.
   * Users can only update their own profile.
   */
  @Patch('me')
  @ApiOperation({ summary: 'Update current user profile' })
  @ApiResponse({ status: 200, description: 'Returns the updated user' })
  updateProfile(@CurrentUser() user: ActiveUser, @Body() updateUserDto: UpdateUserDto) {
    return this.usersService.update(user.id, updateUserDto);
  }

  /**
   * Update any user (admin only).
   */
  @Patch(':id')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Update user by ID (admin only)' })
  @ApiResponse({ status: 200, description: 'Returns the updated user' })
  @ApiResponse({ status: 404, description: 'User not found' })
  update(@Param('id', ParseUUIDPipe) id: string, @Body() updateUserDto: UpdateUserDto) {
    return this.usersService.update(id, updateUserDto);
  }

  /**
   * Soft-delete a user (admin only).
   * The user record is preserved but excluded from queries.
   */
  @Delete(':id')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Soft-delete user (admin only)' })
  @ApiResponse({ status: 200, description: 'User deleted successfully' })
  @ApiResponse({ status: 404, description: 'User not found' })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.usersService.remove(id);
  }
}
