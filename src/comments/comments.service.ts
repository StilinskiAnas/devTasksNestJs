/**
 * Comments Service
 * ==================
 * Manages comments on tasks with ownership checks.
 *
 * KEY CONCEPT: Ownership Validation
 * Users should only be able to edit/delete their OWN comments (unless admin).
 * This is a common authorization pattern that goes beyond role-based access.
 */
import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Comment } from './entities/comment.entity';
import { CreateCommentDto } from './dto/create-comment.dto';
import { UpdateCommentDto } from './dto/update-comment.dto';
import { ActiveUser } from '../common/interfaces/active-user.interface';
import { UserRole } from '../common/enums/user-role.enum';

@Injectable()
export class CommentsService {
  constructor(
    @InjectRepository(Comment)
    private readonly commentsRepository: Repository<Comment>,
  ) {}

  /**
   * Create a comment on a task.
   * The taskId comes from the URL param, authorId from the JWT.
   */
  async create(
    taskId: string,
    createCommentDto: CreateCommentDto,
    authorId: string,
  ): Promise<Comment> {
    const comment = this.commentsRepository.create({
      ...createCommentDto,
      taskId,
      authorId,
    });

    const savedComment = await this.commentsRepository.save(comment);
    return this.findOne(taskId, savedComment.id);
  }

  /**
   * Find all comments for a specific task.
   * Ordered by creation date (oldest first) for chronological reading.
   */
  async findAllByTask(taskId: string): Promise<Comment[]> {
    return this.commentsRepository.find({
      where: { taskId },
      relations: ['author'],
      order: { createdAt: 'ASC' },
    });
  }

  /**
   * Find a specific comment by ID (scoped to a task).
   */
  async findOne(taskId: string, commentId: string): Promise<Comment> {
    const comment = await this.commentsRepository.findOne({
      where: { id: commentId, taskId },
      relations: ['author'],
    });

    if (!comment) {
      throw new NotFoundException(`Comment with ID "${commentId}" not found`);
    }

    return comment;
  }

  /**
   * Update a comment (only the author or admin can update).
   *
   * KEY CONCEPT: Ownership Check
   * Before allowing the update, we verify that the requesting user
   * is either the comment author or has an admin role.
   */
  async update(
    taskId: string,
    commentId: string,
    updateCommentDto: UpdateCommentDto,
    user: ActiveUser,
  ): Promise<Comment> {
    const comment = await this.findOne(taskId, commentId);

    // Check ownership: only the author or admin can update
    this.checkOwnership(comment, user);

    Object.assign(comment, updateCommentDto);
    await this.commentsRepository.save(comment);
    return this.findOne(taskId, commentId);
  }

  /**
   * Soft-delete a comment (only the author or admin can delete).
   */
  async remove(taskId: string, commentId: string, user: ActiveUser): Promise<void> {
    const comment = await this.findOne(taskId, commentId);
    this.checkOwnership(comment, user);
    await this.commentsRepository.softRemove(comment);
  }

  /**
   * Verify that the user is the comment author or an admin.
   * Throws ForbiddenException if the check fails.
   */
  private checkOwnership(comment: Comment, user: ActiveUser): void {
    if (comment.authorId !== user.id && user.role !== UserRole.ADMIN) {
      throw new ForbiddenException('You can only modify your own comments');
    }
  }
}
