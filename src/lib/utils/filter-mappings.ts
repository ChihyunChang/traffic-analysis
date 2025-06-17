/**
 * Utility functions to map between API filter values (PascalCase) and UI translation keys (snake_case)
 */

// Task Status Mappings - API uses PascalCase, UI translations use snake_case
export const TASK_STATUS_API_TO_TRANSLATION = {
  Completed: 'completed',
  Failed: 'failed',
  'Not started': 'not_started',
  Pending: 'pending',
  Running: 'running',
  Stopped: 'stopped',
} as const;

export const TASK_STATUS_TRANSLATION_TO_API = {
  completed: 'Completed',
  failed: 'Failed',
  not_started: 'Not started',
  pending: 'Pending',
  running: 'Running',
  stopped: 'Stopped',
} as const;

// User Group Mappings - API uses PascalCase, UI translations use snake_case
export const USER_GROUP_API_TO_TRANSLATION = {
  Admin: 'admin',
  Operator: 'operator',
} as const;

export const USER_GROUP_TRANSLATION_TO_API = {
  admin: 'Admin',
  operator: 'Operator',
} as const;

/**
 * Convert API task status (PascalCase) to translation key (snake_case)
 */
export function mapTaskStatusToTranslationKey(apiStatus: string): string {
  return (
    TASK_STATUS_API_TO_TRANSLATION[apiStatus as keyof typeof TASK_STATUS_API_TO_TRANSLATION] ||
    apiStatus.toLowerCase()
  );
}

/**
 * Convert translation key (snake_case) to API task status (PascalCase)
 */
export function mapTaskStatusToAPI(translationKey: string): string {
  return (
    TASK_STATUS_TRANSLATION_TO_API[translationKey as keyof typeof TASK_STATUS_TRANSLATION_TO_API] ||
    translationKey
  );
}

/**
 * Convert API user group (PascalCase) to translation key (snake_case)
 */
export function mapUserGroupToTranslationKey(apiGroup: string): string {
  return (
    USER_GROUP_API_TO_TRANSLATION[apiGroup as keyof typeof USER_GROUP_API_TO_TRANSLATION] ||
    apiGroup.toLowerCase()
  );
}

/**
 * Convert translation key (snake_case) to API user group (PascalCase)
 */
export function mapUserGroupToAPI(translationKey: string): string {
  return (
    USER_GROUP_TRANSLATION_TO_API[translationKey as keyof typeof USER_GROUP_TRANSLATION_TO_API] ||
    translationKey
  );
}
