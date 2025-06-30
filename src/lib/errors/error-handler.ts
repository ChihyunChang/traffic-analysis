import { notifications } from '@mantine/notifications';
import { AxiosError } from 'axios';
import type { TFunction } from 'i18next';
import { z } from 'zod';

import { ApiError } from '@/lib/api';

// Error types for categorization
export const ErrorType = {
  AUTHENTICATION: 'AUTHENTICATION',
  AUTHORIZATION: 'AUTHORIZATION',
  BUSINESS_LOGIC: 'BUSINESS_LOGIC',
  FILE_UPLOAD: 'FILE_UPLOAD',
  NETWORK: 'NETWORK',
  NOT_FOUND: 'NOT_FOUND',
  SERVER_ERROR: 'SERVER_ERROR',
  TIMEOUT: 'TIMEOUT',
  UNKNOWN: 'UNKNOWN',
  VALIDATION: 'VALIDATION',
} as const;

export type ErrorType = (typeof ErrorType)[keyof typeof ErrorType];

// Error severity levels
export const ErrorSeverity = {
  CRITICAL: 'critical',
  ERROR: 'error',
  INFO: 'info',
  WARNING: 'warning',
} as const;

export type ErrorSeverity = (typeof ErrorSeverity)[keyof typeof ErrorSeverity];

// Error context interface
export interface ErrorContext {
  action?: string; // What the user was trying to do
  resource?: string; // What resource was being accessed
  details?: Record<string, unknown>; // Additional context
}

// Standardized error interface
export interface StandardError {
  type: ErrorType;
  severity: ErrorSeverity;
  message: string;
  title: string;
  code?: string;
  context?: ErrorContext;
  originalError?: unknown;
}

// Error mapping configuration
const errorTypeMap: Record<number, ErrorType> = {
  400: ErrorType.VALIDATION,
  401: ErrorType.AUTHENTICATION,
  403: ErrorType.AUTHORIZATION,
  404: ErrorType.NOT_FOUND,
  408: ErrorType.TIMEOUT,
  422: ErrorType.VALIDATION,
  500: ErrorType.SERVER_ERROR,
  502: ErrorType.SERVER_ERROR,
  503: ErrorType.SERVER_ERROR,
  504: ErrorType.TIMEOUT,
};

// Get error type from HTTP status code
function getErrorTypeFromStatus(status: number): ErrorType {
  return errorTypeMap[status] ?? ErrorType.UNKNOWN;
}

// Extract message from nested error objects
function extractNestedErrorMessage(data: unknown): string {
  if (!data || typeof data !== 'object') {
    return 'Request failed';
  }

  const errorData = data as Record<string, unknown>;

  if (typeof errorData.message === 'string') {
    // Handle specific API error messages that need translation
    if (errorData.message === 'No Recipes matches the given query.') {
      return 'Recipe not found';
    }
    return errorData.message;
  }

  if (typeof errorData.error === 'string') {
    // Handle specific API error messages that need translation
    if (errorData.error === 'No Recipes matches the given query.') {
      return 'Recipe not found';
    }
    return errorData.error;
  }

  if (typeof errorData.message === 'object' && errorData.message) {
    const firstError = Object.values(errorData.message)[0];
    return typeof firstError === 'string' ? firstError : JSON.stringify(errorData.message);
  }

  if (typeof errorData.error === 'object' && errorData.error) {
    const firstError = Object.values(errorData.error)[0];
    return typeof firstError === 'string' ? firstError : JSON.stringify(errorData.error);
  }

  return 'Request failed';
}

// Handle Axios network errors
function handleAxiosNetworkError(error: AxiosError): {
  message: string;
  type: ErrorType;
  code?: string;
  details?: Record<string, unknown>;
} {
  return {
    code: 'NETWORK_ERROR',
    message: error.message ?? 'Network connection failed',
    type: ErrorType.NETWORK,
  };
}

// Handle Axios timeout errors
function handleAxiosTimeoutError(): {
  message: string;
  type: ErrorType;
  code?: string;
  details?: Record<string, unknown>;
} {
  return {
    code: 'TIMEOUT',
    message: 'Request timed out. Please try again.',
    type: ErrorType.TIMEOUT,
  };
}

// Handle Axios API response errors
function handleAxiosApiError(error: AxiosError): {
  message: string;
  type: ErrorType;
  code?: string;
  details?: Record<string, unknown>;
} {
  const status = error.response?.status ?? 0;
  const data = error.response?.data;

  const errorMessage = extractNestedErrorMessage(data) ?? error.message ?? 'Request failed';

  return {
    code:
      data && typeof data === 'object' && 'code' in data && typeof data.code === 'string'
        ? data.code
        : `HTTP_${status}`,
    details:
      data && typeof data === 'object'
        ? ('details' in data && (data.details as Record<string, unknown>)) ||
          ('errors' in data && (data.errors as Record<string, unknown>)) ||
          undefined
        : undefined,
    message: errorMessage,
    type: getErrorTypeFromStatus(status),
  };
}

// Handle Axios errors
function handleAxiosError(error: AxiosError): {
  message: string;
  type: ErrorType;
  code?: string;
  details?: Record<string, unknown>;
} {
  // Network error (no response)
  if (!error.response) {
    return handleAxiosNetworkError(error);
  }

  const status = error.response.status;

  // Timeout error
  if (error.code === 'ECONNABORTED' || status === 408 || status === 504) {
    return handleAxiosTimeoutError();
  }

  // API error with response
  return handleAxiosApiError(error);
}

// Handle Zod validation errors
function handleZodError(error: z.ZodError): {
  message: string;
  type: ErrorType;
  code?: string;
  details?: Record<string, unknown>;
} {
  const issues = error.errors.map((e) => `${e.path.join('.')}: ${e.message}`);
  return {
    code: 'VALIDATION_ERROR',
    details: { issues },
    message: issues.length === 1 ? issues[0] : 'Validation failed',
    type: ErrorType.VALIDATION,
  };
}

// Handle ApiError (custom API error class)
function handleApiError(error: ApiError): {
  message: string;
  type: ErrorType;
  code?: string;
  details?: Record<string, unknown>;
} {
  return {
    code: error.data?.code,
    details: error.data?.details,
    message: error.message,
    type: getErrorTypeFromStatus(error.status),
  };
}

// Handle standard Error instances
function handleStandardError(error: Error): {
  message: string;
  type: ErrorType;
  code?: string;
  details?: Record<string, unknown>;
} {
  return {
    code: error.name,
    message: error.message,
    type: ErrorType.UNKNOWN,
  };
}

// Handle string errors
function handleStringError(error: string): {
  message: string;
  type: ErrorType;
  code?: string;
  details?: Record<string, unknown>;
} {
  return {
    message: error,
    type: ErrorType.UNKNOWN,
  };
}

// Handle unknown errors
function handleUnknownError(): {
  message: string;
  type: ErrorType;
  code?: string;
  details?: Record<string, unknown>;
} {
  return {
    code: 'UNKNOWN_ERROR',
    message: 'An unexpected error occurred',
    type: ErrorType.UNKNOWN,
  };
}

// Extract error details from various error types
export function extractErrorDetails(error: unknown): {
  message: string;
  type: ErrorType;
  code?: string;
  details?: Record<string, unknown>;
} {
  if (error instanceof AxiosError) {
    return handleAxiosError(error);
  }

  if (error instanceof ApiError) {
    return handleApiError(error);
  }

  if (error instanceof z.ZodError) {
    return handleZodError(error);
  }

  if (error instanceof Error) {
    return handleStandardError(error);
  }

  if (typeof error === 'string') {
    return handleStringError(error);
  }

  return handleUnknownError();
}

// Get user-friendly error message based on error type and context
export function getUserFriendlyMessage(
  error: StandardError,
  t: TFunction,
  namespace = 'errors'
): { title: string; message: string } {
  const { type, context } = error;
  const resource = context?.resource ?? 'resource';
  const action = context?.action ?? 'action';

  // Define message patterns for each error type
  const messagePatterns: Record<ErrorType, { title: string; message: string }> = {
    [ErrorType.NETWORK]: {
      message: t(
        `${namespace}:network.message`,
        'Unable to connect to the server. Please check your internet connection and try again.'
      ),
      title: t(`${namespace}:network.title`, 'Connection Error'),
    },
    [ErrorType.VALIDATION]: {
      message:
        error.message ||
        t(`${namespace}:validation.message`, 'Please check your input and try again.'),
      title: t(`${namespace}:validation.title`, 'Validation Error'),
    },
    [ErrorType.AUTHENTICATION]: {
      message: t(`${namespace}:authentication.message`, 'Please log in to continue.'),
      title: t(`${namespace}:authentication.title`, 'Authentication Required'),
    },
    [ErrorType.AUTHORIZATION]: {
      message: t(
        `${namespace}:authorization.message`,
        'You do not have permission to {{action}} this {{resource}}.',
        { action, resource }
      ),
      title: t(`${namespace}:authorization.title`, 'Access Denied'),
    },
    [ErrorType.NOT_FOUND]: {
      message: t(
        `${namespace}:notFound.message`,
        'The {{resource}} you are looking for could not be found.',
        { resource }
      ),
      title: t(`${namespace}:notFound.title`, 'Not Found'),
    },
    [ErrorType.SERVER_ERROR]: {
      message: t(
        `${namespace}:serverError.message`,
        'An error occurred on the server. Please try again later.'
      ),
      title: t(`${namespace}:serverError.title`, 'Server Error'),
    },
    [ErrorType.TIMEOUT]: {
      message: t(
        `${namespace}:timeout.message`,
        'The request took too long to complete. Please try again.'
      ),
      title: t(`${namespace}:timeout.title`, 'Request Timeout'),
    },
    [ErrorType.FILE_UPLOAD]: {
      message:
        error.message ||
        t(`${namespace}:fileUpload.message`, 'Failed to upload the file. Please try again.'),
      title: t(`${namespace}:fileUpload.title`, 'Upload Error'),
    },
    [ErrorType.BUSINESS_LOGIC]: {
      message:
        error.message ||
        t(`${namespace}:businessLogic.message`, 'The operation could not be completed.'),
      title: t(`${namespace}:businessLogic.title`, 'Operation Failed'),
    },
    [ErrorType.UNKNOWN]: {
      message:
        error.message ||
        t(`${namespace}:unknown.message`, 'An unexpected error occurred. Please try again.'),
      title: t(`${namespace}:unknown.title`, 'Error'),
    },
  };

  return messagePatterns[type] || messagePatterns[ErrorType.UNKNOWN];
}

// Main error handler function
export function handleError(
  error: unknown,
  context?: ErrorContext,
  options?: {
    showNotification?: boolean;
    severity?: ErrorSeverity;
    t?: TFunction;
    namespace?: string;
    onRetry?: () => void;
  }
): StandardError {
  const { showNotification = true, severity, t, namespace = 'errors', onRetry } = options || {};

  // Extract error details
  const errorDetails = extractErrorDetails(error);

  // Create standard error object
  const standardError: StandardError = {
    code: errorDetails.code,
    context,
    message: errorDetails.message,
    originalError: error,
    severity: severity || getSeverityFromErrorType(errorDetails.type),
    title: 'Error',
    type: errorDetails.type,
  };

  // Get user-friendly messages if translation function is provided
  if (t) {
    const userFriendly = getUserFriendlyMessage(standardError, t, namespace);
    standardError.title = userFriendly.title;
    standardError.message = userFriendly.message;
  }

  // Log error for debugging
  if (import.meta.env.DEV) {
    console.error('[Error Handler]', {
      context,
      error: standardError,
      originalError: error,
    });
  }

  // Show notification if enabled
  if (showNotification) {
    showErrorNotification(standardError, onRetry);
  }

  return standardError;
}

// Get severity based on error type
function getSeverityFromErrorType(type: ErrorType): ErrorSeverity {
  switch (type) {
    case ErrorType.NETWORK:
    case ErrorType.TIMEOUT:
      return ErrorSeverity.WARNING;
    case ErrorType.SERVER_ERROR:
      return ErrorSeverity.CRITICAL;
    case ErrorType.VALIDATION:
    case ErrorType.NOT_FOUND:
      return ErrorSeverity.INFO;
    default:
      return ErrorSeverity.ERROR;
  }
}

// Show error notification
function showErrorNotification(error: StandardError, onRetry?: () => void) {
  const colorMap: Record<ErrorSeverity, string> = {
    [ErrorSeverity.INFO]: 'blue',
    [ErrorSeverity.WARNING]: 'yellow',
    [ErrorSeverity.ERROR]: 'red',
    [ErrorSeverity.CRITICAL]: 'red',
  };

  const autoCloseMap: Record<ErrorSeverity, number | false> = {
    [ErrorSeverity.INFO]: 5000,
    [ErrorSeverity.WARNING]: 7000,
    [ErrorSeverity.ERROR]: 10000,
    [ErrorSeverity.CRITICAL]: false, // Don't auto-close critical errors
  };

  notifications.show({
    autoClose: autoCloseMap[error.severity],
    color: colorMap[error.severity],
    message: error.message,
    title: error.title,
    withCloseButton: true,
    ...(onRetry && {
      actions: [
        {
          label: 'Retry',
          onClick: onRetry,
        },
      ],
    }),
  });
}

// Utility function for handling async operations with error handling
export async function withErrorHandling<T>(
  operation: () => Promise<T>,
  context?: ErrorContext,
  options?: Parameters<typeof handleError>[2]
): Promise<T | null> {
  try {
    return await operation();
  } catch (error) {
    handleError(error, context, options);
    return null;
  }
}

// React Query error handler factory
export function createQueryErrorHandler(
  context: ErrorContext,
  t?: TFunction
): (error: unknown) => void {
  return (error: unknown) => {
    handleError(error, context, { showNotification: true, t });
  };
}

// Form validation error handler
export function handleFormValidationError(
  errors: Record<string, string | string[]>,
  t?: TFunction
): void {
  const errorCount = Object.keys(errors).length;
  const message =
    errorCount === 1
      ? Object.values(errors)[0]
      : t
        ? t('errors:validation.multiple', {
            count: errorCount,
            defaultValue: `Please fix {{count}} validation errors`,
          })
        : `Please fix ${errorCount} validation errors`;

  notifications.show({
    autoClose: errorCount > 1 ? 10000 : 5000,
    color: 'yellow',
    message,
    title: t ? t('errors:validation.title', 'Validation Error') : 'Validation Error',
  });
}
