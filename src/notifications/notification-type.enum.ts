/**
 * Notification Type Enumeration
 * ===============================
 * Defines the types of notifications the system can generate.
 * Each type corresponds to a specific event in the application.
 */
export enum NotificationType {
  /** When a task is assigned to a user */
  TASK_ASSIGNED = 'task_assigned',

  /** When a task's due date is approaching (within 24 hours) */
  TASK_DUE_SOON = 'task_due_soon',

  /** When a comment is added to a task the user is involved with */
  COMMENT_ADDED = 'comment_added',

  /** When a task's status changes */
  STATUS_CHANGED = 'status_changed',
}
