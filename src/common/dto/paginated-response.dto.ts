/**
 * Paginated Response DTO
 * =======================
 * Generic wrapper for paginated API responses.
 *
 * KEY CONCEPT: Generics in DTOs
 * TypeScript generics allow this single class to wrap any entity type.
 * Usage: new PaginatedResponse<Task>(tasks, total, query)
 */
export class PaginatedResponse<T> {
  /** The array of items for the current page */
  data: T[];

  /** Pagination metadata */
  meta: {
    /** Current page number */
    page: number;
    /** Items per page */
    limit: number;
    /** Total number of items across all pages */
    totalItems: number;
    /** Total number of pages */
    totalPages: number;
    /** Whether there is a next page */
    hasNextPage: boolean;
    /** Whether there is a previous page */
    hasPreviousPage: boolean;
  };

  constructor(data: T[], totalItems: number, page: number, limit: number) {
    this.data = data;
    const totalPages = Math.ceil(totalItems / limit);
    this.meta = {
      page,
      limit,
      totalItems,
      totalPages,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1,
    };
  }
}
