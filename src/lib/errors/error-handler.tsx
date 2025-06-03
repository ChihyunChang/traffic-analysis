import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { ErrorService } from './error-service';

interface ErrorHandlerProps {
  children: React.ReactNode;
}

export function ErrorHandler({ children }: ErrorHandlerProps) {
  const queryClient = useQueryClient();

  useEffect(() => {
    // Set up global query error handler
    const defaultOptions = queryClient.getDefaultOptions();
    
    queryClient.setDefaultOptions({
      ...defaultOptions,
      mutations: {
        ...defaultOptions.mutations,
        onError: (error) => {
          // Automatically show error notifications for mutations
          ErrorService.showError(error);
        },
      },
      queries: {
        ...defaultOptions.queries,
        retry: (failureCount, error) => {
          // Don't retry on auth errors
          if (ErrorService.isAuthError(error)) {
            return false;
          }
          // Don't retry on validation errors
          if (ErrorService.isValidationError(error)) {
            return false;
          }
          // Retry network errors up to 3 times
          if (ErrorService.isNetworkError(error)) {
            return failureCount < 3;
          }
          // Default: retry once
          return failureCount < 1;
        },
        retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
      },
    });
  }, [queryClient]);

  return <>{children}</>;
}