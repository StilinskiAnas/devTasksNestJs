/**
 * Comments Controller
 * =====================
 * Handles CRUD for comments nested under tasks.
 *
 * KEY CONCEPT: Nested Routes / Sub-Resources
 * ───────────────────────────────────────────
 * Comments are accessed through their parent task:
 *   POST   /api/tasks/:taskId/comments        — Create comment on task
 *   GET    /api/tasks/:taskId/comments        — List comments on task
 *   GET    /api/tasks/:taskId/comments/:id    — Get specific comment
 *   PATCH  /api/tasks/:taskId/comments/:id    — Update comment
 *   DELETE /api/tasks/:taskId/comments/:id    — Delete comment
 *
 * @Controller('tasks/:taskId/comments') sets the base path.
 * The :taskId parameter is available in every method via @Param('taskId').
 */
import { Controller, Get, Post, Patch, Delete, Body, Param, ParseUUIDPipe } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { CommentsService } from './comments.service';
import { CreateCommentDto } from './dto/create-comment.dto';
import { UpdateCommentDto } from './dto/update-comment.dto';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { ActiveUser } from '../common/interfaces/active-user.interface';

@ApiTags('Comments')
@ApiBearerAuth('access-token')
@Controller('tasks/:taskId/comments')
export class CommentsController {
  constructor(private readonly commentsService: CommentsService) {}

  @Post()
  @ApiOperation({ summary: 'Add a comment to a task' })
  @ApiResponse({ status: 201, description: 'Comment created' })
  create(
    @Param('taskId', ParseUUIDPipe) taskId: string,
    @Body() createCommentDto: CreateCommentDto,
    @CurrentUser() user: ActiveUser,
  ) {
    return this.commentsService.create(taskId, createCommentDto, user.id);
  }

  @Get()
  @ApiOperation({ summary: 'List all comments on a task' })
  @ApiResponse({ status: 200, description: 'Returns all comments for the task' })
  findAll(@Param('taskId', ParseUUIDPipe) taskId: string) {
    return this.commentsService.findAllByTask(taskId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a specific comment' })
  @ApiResponse({ status: 200, description: 'Returns the comment' })
  @ApiResponse({ status: 404, description: 'Comment not found' })
  findOne(@Param('taskId', ParseUUIDPipe) taskId: string, @Param('id', ParseUUIDPipe) id: string) {
    return this.commentsService.findOne(taskId, id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a comment (author or admin only)' })
  @ApiResponse({ status: 200, description: 'Comment updated' })
  @ApiResponse({ status: 403, description: 'Not the comment author' })
  update(
    @Param('taskId', ParseUUIDPipe) taskId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateCommentDto: UpdateCommentDto,
    @CurrentUser() user: ActiveUser,
  ) {
    return this.commentsService.update(taskId, id, updateCommentDto, user);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a comment (author or admin only)' })
  @ApiResponse({ status: 200, description: 'Comment deleted' })
  @ApiResponse({ status: 403, description: 'Not the comment author' })
  remove(
    @Param('taskId', ParseUUIDPipe) taskId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: ActiveUser,
  ) {
    return this.commentsService.remove(taskId, id, user);
  }
}
