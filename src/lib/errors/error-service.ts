import { notifications } from '@mantine/notifications';
import { AxiosError } from 'axios';
import { ZodError } from 'zod';

import { ApiError } from '@/lib/api';
import i18n from '@/lib/i18n';

export type ErrorCode = 
  // API Errors
  | 'API_NETWORK_ERROR'
  | 'API_TIMEOUT'
  | 'API_UNAUTHORIZED'
  | 'API_FORBIDDEN'
  | 'API_NOT_FOUND'
  | 'API_CONFLICT'
  | 'API_VALIDATION_ERROR'
  | 'API_SERVER_ERROR'
  | 'API_UNKNOWN_ERROR'
  // Validation Errors
  | 'VALIDATION_REQUIRED_FIELD'
  | 'VALIDATION_INVALID_FORMAT'
  | 'VALIDATION_MIN_LENGTH'
  | 'VALIDATION_MAX_LENGTH'
  | 'VALIDATION_INVALID_TYPE'
  // Business Logic Errors
  | 'TASK_ALREADY_RUNNING'
  | 'RECIPE_IN_USE'
  | 'MODEL_INCOMPATIBLE'
  | 'LICENSE_EXPIRED'
  | 'INSUFFICIENT_PERMISSIONS'
  // File Errors
  | 'FILE_TOO_LARGE'
  | 'FILE_INVALID_TYPE'
  | 'FILE_UPLOAD_FAILED'
  // WebSocket Errors
  | 'WEBSOCKET_CONNECTION_FAILED'
  | 'WEBSOCKET_CONNECTION_LOST';

export interface ErrorContext {
  field?: string;
  value?: unknown;
  limit?: number;
  expected?: string;
  actual?: string;
  details?: Record<string, unknown>;
}

export interface ErrorInfo {
  code: ErrorCode;
  message: string;
  context?: ErrorContext;
  originalError?: unknown;
}

export class ErrorService {
  private static getErrorCode(error: unknown): ErrorCode {
    // Handle Axios errors
    if (error instanceof AxiosError) {
      if (!error.response) {
        return error.code === 'ECONNABORTED' ? 'API_TIMEOUT' : 'API_NETWORK_ERROR';
      }
      
      switch (error.response.status) {
        case 401: return 'API_UNAUTHORIZED';
        case 403: return 'API_FORBIDDEN';
        case 404: return 'API_NOT_FOUND';
        case 409: return 'API_CONFLICT';
        case 422: return 'API_VALIDATION_ERROR';
        case 500: return 'API_SERVER_ERROR';
        default: return 'API_UNKNOWN_ERROR';
      }
    }

    // Handle our custom API errors
    if (error instanceof ApiError) {
      if (error.data?.code) {
        return error.data.code as ErrorCode;
      }
      
      switch (error.status) {
        case 401: return 'API_UNAUTHORIZED';
        case 403: return 'API_FORBIDDEN';
        case 404: return 'API_NOT_FOUND';
        case 409: return 'API_CONFLICT';
        case 422: return 'API_VALIDATION_ERROR';
        case 500: return 'API_SERVER_ERROR';
        default: return 'API_UNKNOWN_ERROR';
      }
    }

    // Handle Zod validation errors
    if (error instanceof ZodError) {
      const firstError = error.errors[0];
      if (!firstError) return 'VALIDATION_INVALID_FORMAT';
      
      switch (firstError.code) {
        case 'invalid_type':
          return firstError.expected === 'never' ? 'VALIDATION_REQUIRED_FIELD' : 'VALIDATION_INVALID_TYPE';
        case 'too_small':
          return 'VALIDATION_MIN_LENGTH';
        case 'too_big':
          return 'VALIDATION_MAX_LENGTH';
        default:
          return 'VALIDATION_INVALID_FORMAT';
      }
    }

    return 'API_UNKNOWN_ERROR';
  }

  private static getErrorContext(error: unknown): ErrorContext | undefined {
    if (error instanceof ZodError) {
      const firstError = error.errors[0];
      if (!firstError) return undefined;
      
      // Type-safe access to Zod error properties
      const zodError = firstError as unknown as Record<string, unknown>;
      
      const getStringValue = (key: string): string | undefined => {
        if (key in zodError) {
          const value = zodError[key];
          if (typeof value === 'string') return value;
          if (value != null) return String(value);
        }
        return undefined;
      };
      
      return {
        actual: getStringValue('received'),
        expected: getStringValue('expected'),
        field: firstError.path.join('.'),
        value: firstError.message,
      };
    }

    if (error instanceof ApiError && error.data?.details) {
      return error.data.details as ErrorContext;
    }

    return undefined;
  }

  private static getTranslatedMessage(code: ErrorCode, context?: ErrorContext): string {
    const t = i18n.t;
    const namespace = 'common';
    
    // Try to get specific error message first
    const specificKey = `errors.${code}`;
    if (i18n.exists(`${namespace}:${specificKey}`)) {
      return t(`${namespace}:${specificKey}`, context as Record<string, unknown>);
    }

    // Fall back to generic messages by category
    const category = code.split('_')[0];
    const genericKey = `errors.${category}_GENERIC`;
    if (i18n.exists(`${namespace}:${genericKey}`)) {
      return t(`${namespace}:${genericKey}`, context as Record<string, unknown>);
    }

    // Final fallback
    return t(`${namespace}:errors.UNKNOWN_ERROR`);
  }

  static parseError(error: unknown): ErrorInfo {
    const code = this.getErrorCode(error);
    const context = this.getErrorContext(error);
    
    // Get custom message from API if available
    let message: string;
    if (error instanceof ApiError && error.data?.message) {
      message = error.data.message;
    } else if (error instanceof Error && error.message) {
      message = error.message;
    } else {
      message = this.getTranslatedMessage(code, context);
    }

    return {
      code,
      context,
      message,
      originalError: error,
    };
  }

  static showError(
    error: unknown,
    options?: {
      title?: string;
      autoClose?: number | false;
      withCloseButton?: boolean;
    }
  ): void {
    const errorInfo = this.parseError(error);
    
    notifications.show({
      autoClose: options?.autoClose ?? 5000,
      color: 'red',
      message: errorInfo.message,
      title: options?.title || i18n.t('common:errors.errorTitle'),
      withCloseButton: options?.withCloseButton ?? true,
    });
  }

  static showSuccess(
    message: string | { key: string; options?: Record<string, unknown> },
    options?: {
      title?: string;
      autoClose?: number | false;
      withCloseButton?: boolean;
    }
  ): void {
    const translatedMessage = typeof message === 'string' 
      ? message 
      : i18n.t(`common:${message.key}`, message.options);

    notifications.show({
      autoClose: options?.autoClose ?? 3000,
      color: 'green',
      message: translatedMessage,
      title: options?.title || i18n.t('common:notifications.success'),
      withCloseButton: options?.withCloseButton ?? true,
    });
  }

  static getFieldError(error: unknown, fieldName: string): string | undefined {
    if (!(error instanceof ZodError)) return undefined;
    
    const fieldError = error.errors.find(
      err => err.path.join('.') === fieldName
    );
    
    if (!fieldError) return undefined;
    
    const context: ErrorContext = {
      field: fieldName,
      value: fieldError.message,
    };
    
    return this.getTranslatedMessage(
      this.getErrorCode(error),
      context
    );
  }

  static isNetworkError(error: unknown): boolean {
    const errorInfo = this.parseError(error);
    return errorInfo.code === 'API_NETWORK_ERROR' || errorInfo.code === 'API_TIMEOUT';
  }

  static isAuthError(error: unknown): boolean {
    const errorInfo = this.parseError(error);
    return errorInfo.code === 'API_UNAUTHORIZED' || errorInfo.code === 'API_FORBIDDEN';
  }

  static isValidationError(error: unknown): boolean {
    return error instanceof ZodError || 
           (error instanceof ApiError && error.status === 422);
  }
}