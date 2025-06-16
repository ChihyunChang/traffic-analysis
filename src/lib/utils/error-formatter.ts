import type { AxiosError } from 'axios';
import { ZodError } from 'zod';

/**
 * Django REST Framework error response format
 */
interface DRFErrorResponse {
  // Field-specific errors
  [field: string]: string | string[] | DRFErrorResponse | undefined;
  // General errors
  detail?: string;
  non_field_errors?: string[];
}

export interface FormattedError {
  title: string;
  message: string;
  details?: string[];
  type: 'validation' | 'api' | 'network' | 'unknown';
}

/**
 * Format field name to be more user-friendly
 */
function formatFieldName(field: string): string {
  // Convert snake_case to Title Case
  return field
    .split('_')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

/**
 * Extract all error messages from a Django REST Framework error response
 */
function extractDRFErrors(errors: DRFErrorResponse, parentField = ''): string[] {
  const messages: string[] = [];

  // Handle general detail message
  if (errors.detail && typeof errors.detail === 'string') {
    messages.push(errors.detail);
  }

  // Handle non-field errors
  if (errors.non_field_errors && Array.isArray(errors.non_field_errors)) {
    messages.push(...errors.non_field_errors);
  }

  // Handle field-specific errors
  Object.entries(errors).forEach(([field, value]) => {
    if (field === 'detail' || field === 'non_field_errors') return;

    const fieldName = parentField ? `${parentField}.${field}` : field;
    const formattedField = formatFieldName(fieldName);

    if (typeof value === 'string') {
      messages.push(`${formattedField}: ${value}`);
    } else if (Array.isArray(value)) {
      value.forEach(error => {
        if (typeof error === 'string') {
          messages.push(`${formattedField}: ${error}`);
        }
      });
    } else if (typeof value === 'object' && value !== null) {
      // Recursively extract nested errors
      const nestedErrors = extractDRFErrors(value as DRFErrorResponse, fieldName);
      messages.push(...nestedErrors);
    }
  });

  return messages;
}

export class ErrorFormatter {
  /**
   * Parse an error and extract meaningful information
   */
  static parse(error: unknown): FormattedError {
    // Handle Zod validation errors
    if (error instanceof ZodError) {
      return this.formatZodError(error);
    }

    // Handle Axios errors
    if (error && typeof error === 'object' && 'isAxiosError' in error) {
      return this.formatAxiosError(error as AxiosError<DRFErrorResponse>);
    }

    // Handle generic Error instances
    if (error instanceof Error) {
      return this.formatGenericError(error);
    }

    // Handle string errors
    if (typeof error === 'string') {
      return {
        message: error,
        title: 'Error',
        type: 'unknown'
      };
    }

    // Handle unknown errors
    return {
      details: [String(error)],
      message: 'An unexpected error occurred',
      title: 'Unknown Error',
      type: 'unknown'
    };
  }

  /**
   * Get a short summary suitable for notifications
   */
  static getShortSummary(error: unknown): string {
    const formatted = this.parse(error);
    return formatted.title;
  }

  /**
   * Get full details for modal display
   */
  static getFullDetails(error: unknown): {
    title: string;
    message: string;
    details: string[];
    type: string;
  } {
    const formatted = this.parse(error);
    return {
      details: formatted.details || [],
      message: formatted.message,
      title: formatted.title,
      type: formatted.type
    };
  }

  /**
   * Format long error messages for display
   */
  static formatLongMessage(message: string, maxLength: number = 100): string {
    if (message.length <= maxLength) {
      return message;
    }
    return `${message.substring(0, maxLength)}...`;
  }

  /**
   * Format Zod validation errors
   */
  private static formatZodError(error: ZodError): FormattedError {
    const issues = error.issues;
    const firstIssue = issues[0];
    
    const title = 'Validation Error';
    let message = 'Invalid data provided';

    if (firstIssue) {
      // Handle specific Zod error types
      if (firstIssue.code === 'invalid_type') {
        message = `Expected ${firstIssue.expected}, received ${firstIssue.received}`;
        if (firstIssue.path.length > 0) {
          message += ` at ${firstIssue.path.join('.')}`;
        }
      } else {
        message = firstIssue.message;
      }
    }

    const details = issues.map(issue => {
      const path = issue.path.length > 0 ? `${issue.path.join('.')}: ` : '';
      return `${path}${issue.message}`;
    });

    return {
      details,
      message,
      title,
      type: 'validation'
    };
  }

  /**
   * Format Axios/API errors
   */
  private static formatAxiosError(axiosError: AxiosError<DRFErrorResponse>): FormattedError {
    // Network or timeout errors
    if (!axiosError.response) {
      if (axiosError.code === 'ECONNABORTED') {
        return {
          message: 'The request took too long to complete. Please check your connection and try again.',
          title: 'Request Timeout',
          type: 'network'
        };
      }
      return {
        details: [axiosError.message || 'Network request failed'],
        message: 'Unable to connect to the server. Please check your internet connection.',
        title: 'Network Error',
        type: 'network'
      };
    }

    const { status, data } = axiosError.response;

    // Handle different status codes
    let title = 'Request Failed';
    let message = 'An error occurred while processing your request.';
    
    switch (status) {
      case 400:
        title = 'Validation Error';
        message = 'Invalid data sent to server';
        break;
      case 401:
        title = 'Authentication Required';
        message = 'Please log in to continue';
        break;
      case 403:
        title = 'Permission Denied';
        message = 'You don\'t have permission to access this resource';
        break;
      case 404:
        title = 'Not Found';
        message = 'The requested resource does not exist';
        break;
      case 409:
        title = 'Conflict';
        message = 'The request conflicts with the current state';
        break;
      case 422:
        title = 'Invalid Data';
        message = 'The provided data is invalid';
        break;
      case 500:
        title = 'Server Error';
        message = 'Something went wrong on our end';
        break;
      case 502:
      case 503:
        title = 'Service Unavailable';
        message = 'Please try again later';
        break;
    }

    // Extract error messages from response data
    let details: string[] | undefined;
    if (data && typeof data === 'object') {
      const errors = extractDRFErrors(data);
      
      if (errors.length > 0) {
        // For single error, use it as the message
        if (errors.length === 1) {
          message = errors[0];
        } else {
          // For multiple errors, use first as message and rest as details
          message = errors[0];
          details = errors.slice(1);
        }
      }
    }

    return {
      details,
      message,
      title,
      type: 'api'
    };
  }

  /**
   * Format generic Error instances
   */
  private static formatGenericError(error: Error): FormattedError {
    // Check if it might be a network error
    if (error.message?.toLowerCase().includes('network') ||
        error.message?.toLowerCase().includes('fetch')) {
      return {
        message: error.message,
        title: 'Network Error',
        type: 'network'
      };
    }

    return {
      message: error.message || 'An unexpected error occurred',
      title: 'Error',
      type: 'unknown'
    };
  }
}

/**
 * Format an API error into a user-friendly message
 * @deprecated Use ErrorFormatter.parse() instead
 */
export function formatAPIError(error: unknown): {
  title: string;
  message: string;
  details?: string[];
} {
  const formatted = ErrorFormatter.parse(error);
  return {
    details: formatted.details,
    message: formatted.message,
    title: formatted.title
  };
}

/**
 * Convenience function to get error message
 */
export function getErrorMessage(error: unknown): string {
  return ErrorFormatter.parse(error).message;
}

/**
 * Convenience function to get error summary
 */
export function getErrorSummary(error: unknown): string {
  return ErrorFormatter.getShortSummary(error);
}

/**
 * Convenience function to get full error details
 */
export function getErrorDetails(error: unknown) {
  return ErrorFormatter.getFullDetails(error);
}

/**
 * Convenience function to format long messages
 */
export function formatLongMessage(message: string, maxLength?: number): string {
  return ErrorFormatter.formatLongMessage(message, maxLength);
}

/**
 * Log API error details for debugging
 */
export function logAPIError(context: string, error: unknown, additionalData?: unknown): void {
  console.group(`🚨 API Error: ${context}`);
  
  if (error && typeof error === 'object' && 'isAxiosError' in error) {
    const axiosError = error as AxiosError;
    
    console.error('Request Config:', {
      data: axiosError.config?.data,
      headers: axiosError.config?.headers,
      method: axiosError.config?.method,
      url: axiosError.config?.url,
    });
    
    if (axiosError.response) {
      console.error('Response:', {
        data: axiosError.response.data,
        headers: axiosError.response.headers,
        status: axiosError.response.status,
        statusText: axiosError.response.statusText,
      });
    } else {
      console.error('No response received');
      console.error('Error Code:', axiosError.code);
      console.error('Error Message:', axiosError.message);
    }
  } else if (error instanceof ZodError) {
    console.error('Zod Validation Error:', {
      formErrors: error.formErrors,
      issues: error.issues,
    });
  } else {
    console.error('Error:', error);
  }
  
  if (additionalData) {
    console.error('Additional Data:', additionalData);
  }
  
  console.groupEnd();
}