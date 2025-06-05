# Error Handling Guide

## Overview

The Traffic Train Analytics error handling system provides a unified approach to handle errors from:

- API responses (Axios errors)
- React Query operations
- Zod validation
- Business logic errors
- WebSocket connections
- File operations

## Architecture

### 1. Error Service (`error-service.ts`)

Central service that:

- Categorizes errors with specific error codes
- Provides translated error messages
- Shows notifications automatically
- Extracts field-specific errors for forms

### 2. Error Handler Component (`error-handler.tsx`)

Global React Query configuration that:

- Sets smart retry strategies based on error type
- Automatically shows error notifications for mutations
- Prevents retries on auth/validation errors

### 3. useErrorHandler Hook (`use-error-handler.ts`)

React hook providing:

- `handleError()` - Manual error handling
- `handleSuccess()` - Success notifications
- `getFieldError()` - Form field errors
- `createError()` - Create custom errors
- Error type checkers (isNetworkError, isAuthError, etc.)

## Usage Examples

### Basic Query with Error Handling

```typescript
export function useTasks() {
  return useQuery({
    queryKey: ['tasks'],
    queryFn: taskService.getTasks,
    // Errors automatically handled by global handler
  });
}
```

### Mutation with Success Notification

```typescript
export function useCreateTask() {
  const { handleSuccess } = useErrorHandler();

  return useMutation({
    mutationFn: taskService.createTask,
    onSuccess: (data) => {
      handleSuccess('Task created successfully');
    },
    // onError automatically shows notification
  });
}
```

### Custom Error Handling

```typescript
export function useTaskWithCustomError() {
  const { handleError, isNetworkError } = useErrorHandler();

  return useQuery({
    queryKey: ['task'],
    queryFn: taskService.getTask,
    throwOnError: (error) => {
      if (isNetworkError(error)) {
        handleError(error, {
          showNotification: false, // Handle silently
          onError: () => {
            // Custom logic
          },
        });
        return false;
      }
      return true;
    },
  });
}
```

### Form Validation with Field Errors

```typescript
export function TaskForm() {
  const { getFieldError } = useErrorHandler();
  const mutation = useCreateTask();

  return (
    <form>
      <TextInput
        label="Task Name"
        error={getFieldError(mutation.error, 'name')}
      />
    </form>
  );
}
```

### Creating Custom Errors

```typescript
const { createError } = useErrorHandler();

// In your logic
if (someCondition) {
  throw createError('TASK_ALREADY_RUNNING');
}

// With context
throw createError('FILE_TOO_LARGE', {
  limit: '10MB',
});
```

## Error Codes

### API Errors

- `API_NETWORK_ERROR` - Network connection failed
- `API_TIMEOUT` - Request timed out
- `API_UNAUTHORIZED` - 401 errors
- `API_FORBIDDEN` - 403 errors
- `API_NOT_FOUND` - 404 errors
- `API_CONFLICT` - 409 errors
- `API_VALIDATION_ERROR` - 422 errors
- `API_SERVER_ERROR` - 500 errors

### Validation Errors

- `VALIDATION_REQUIRED_FIELD` - Required field missing
- `VALIDATION_INVALID_FORMAT` - Format validation failed
- `VALIDATION_MIN_LENGTH` - Too short
- `VALIDATION_MAX_LENGTH` - Too long
- `VALIDATION_INVALID_TYPE` - Wrong type

### Business Logic Errors

- `TASK_ALREADY_RUNNING` - Task state conflict
- `RECIPE_IN_USE` - Recipe cannot be modified
- `MODEL_INCOMPATIBLE` - Model compatibility issue
- `LICENSE_EXPIRED` - License validation failed
- `INSUFFICIENT_PERMISSIONS` - Permission denied

### File Errors

- `FILE_TOO_LARGE` - File size exceeded
- `FILE_INVALID_TYPE` - Invalid file type
- `FILE_UPLOAD_FAILED` - Upload failed

### WebSocket Errors

- `WEBSOCKET_CONNECTION_FAILED` - Initial connection failed
- `WEBSOCKET_CONNECTION_LOST` - Connection dropped

## Translation Support

All error messages support i18n with interpolation:

```json
{
  "errors": {
    "FILE_TOO_LARGE": "File is too large. Maximum size is {{limit}}.",
    "VALIDATION_MIN_LENGTH": "{{field}} must be at least {{limit}} characters."
  }
}
```

## Best Practices

1. **Let the global handler work** - Don't add error handling unless you need custom behavior
2. **Use error codes** - Prefer error codes over hardcoded messages
3. **Add context** - Include helpful context in errors (field names, limits, etc.)
4. **Handle auth errors globally** - The system redirects to login automatically
5. **Don't retry validation errors** - The system prevents this automatically
6. **Use field errors for forms** - Extract specific field errors for better UX

## Integration with API Services

```typescript
// In your API service
export const taskService = {
  createTask: async (data: CreateTaskRequest): Promise<Task> => {
    try {
      const response = await api.post('/tasks', data);
      return taskSchema.parse(response.data);
    } catch (error) {
      // The error will be caught and categorized automatically
      throw error;
    }
  },
};
```

## Customizing Error Messages

To add new error types:

1. Add the error code to `ErrorCode` type
2. Add translations to `common.json`:
   ```json
   {
     "errors": {
       "MY_CUSTOM_ERROR": "My custom error message with {{context}}"
     }
   }
   ```
3. Use in your code:
   ```typescript
   throw createError('MY_CUSTOM_ERROR', { context: 'value' });
   ```
