import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';

import type { ErrorCode, ErrorContext } from './error-service';
import { ErrorService } from './error-service';

interface UseErrorHandlerOptions {
  showNotification?: boolean;
  onError?: (error: unknown) => void;
}

export function useErrorHandler(options?: UseErrorHandlerOptions) {
  const { t } = useTranslation('common');

  const handleError = useCallback((error: unknown, customOptions?: UseErrorHandlerOptions) => {
    const finalOptions = { ...options, ...customOptions };
    
    // Call custom error handler if provided
    finalOptions.onError?.(error);

    // Show notification if enabled (default: true)
    if (finalOptions.showNotification !== false) {
      ErrorService.showError(error);
    }

    // Log error in development
    if (import.meta.env.DEV) {
      console.error('Error handled:', error);
    }
  }, [options]);

  const handleSuccess = useCallback((message: string, title?: string) => {
    ErrorService.showSuccess(message, { title });
  }, []);

  const getFieldError = useCallback((error: unknown, fieldName: string) => {
    return ErrorService.getFieldError(error, fieldName);
  }, []);

  const createError = useCallback((code: ErrorCode, context?: ErrorContext) => {
    const message = t(`errors.${code}`, context as Record<string, unknown>);
    return new Error(message);
  }, [t]);

  return {
    createError,
    getFieldError,
    handleError,
    handleSuccess,
    isAuthError: ErrorService.isAuthError,
    isNetworkError: ErrorService.isNetworkError,
    isValidationError: ErrorService.isValidationError,
  };
}