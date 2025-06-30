import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

import type { UpdateTaskRequest } from '../../types/api';
import type { TaskPaginationParams } from '../../types/pagination';
import type { 
  TaskFilter, 
  TaskSubmission, 
  TaskUpdate 
} from '../../types/task';
import { taskService } from '../api/task-service';
import { createQueryErrorHandler } from '../errors/error-handler';



// Get all tasks query
export function useTasks(filter?: TaskFilter) {
  const { t } = useTranslation();
  
  return useQuery({
    queryFn: async () => {
      // Use task service with filter support
      return await taskService.getTasks(filter);
    },
    queryKey: ['tasks', filter],
    throwOnError: (error) => {
      const errorHandler = createQueryErrorHandler(
        { action: 'fetch', resource: 'tasks' },
        t
      );
      errorHandler(error);
      return false; // Don't throw, we've handled it
    }
  });
}

// Get paginated tasks
export function useTasksPaginated(params: TaskPaginationParams = {}) {
  return useQuery({
    queryFn: async () => {
      // Use task service for consistency
      const result = await taskService.getTasksPaginated(params);

      // Sort tasks by creation date in descending order (newest first)
      const sortedTasks = [...result.results].sort((a, b) => {
        const dateA = new Date(a.createdAt || 0).getTime();
        const dateB = new Date(b.createdAt || 0).getTime();
        return dateB - dateA; // Descending order (newest first)
      });

      return {
        ...result,
        results: sortedTasks,
      };
    },
    queryKey: ['tasks', 'paginated', params],
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
}

// Get task statistics
export function useTaskStats() {
  return useQuery({
    queryFn: async () => {
      // Use task service stats endpoint
      return await taskService.getTaskStats();
    },
    queryKey: ['taskStats']
  });
}

// Get a single task by ID
export function useTask(id: string) {
  const { t } = useTranslation();
  
  return useQuery({
    enabled: !!id,
    gcTime: 5 * 60 * 1000, // Keep in cache for 5 minutes
    queryFn: async () => {
      if (!id) return null;
      
      // Use task service for consistency
      return await taskService.getTask(id);
    },
    queryKey: ['task', id], 
    staleTime: 30 * 1000, // Consider data fresh for 30 seconds
    throwOnError: (error) => {
      const errorHandler = createQueryErrorHandler(
        { action: 'fetch', details: { taskId: id }, resource: 'task' },
        t
      );
      errorHandler(error);
      return false; // Don't throw, we've handled it
    }
  });
}

// Get task-specific recipe data (recipe as it was when task was created)
export function useTaskRecipe(taskId: string) {
  return useQuery({
    enabled: !!taskId,
    queryFn: async () => {
      if (!taskId) return null;
      
      try {
        return await taskService.getTaskRecipe(taskId);
      } catch (error) {
        console.error('Failed to fetch task recipe:', error);
        throw error;
      }
    },
    queryKey: ['task-recipe', taskId],
    // 10 minutes - recipe shouldn't change once task is created
retry: 1, 
    staleTime: 10 * 60 * 1000,
  });
}

// Create a new task
export function useCreateTask() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (taskSubmission: TaskSubmission) => {
      // Use task service for consistency
      
      const createTaskRequest = {
        description: taskSubmission.description,
        localPath: taskSubmission.videoId || '',
        name: taskSubmission.name,
        priority: taskSubmission.priority,
        recipeId: taskSubmission.recipeId,
        taskType: 'traffic_statistics' as const, // Default, will be updated based on recipe
      };
      
      return await taskService.createTask(createTaskRequest);
    },
    onSuccess: () => {
      // Invalidate tasks query to refetch data
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['taskStats'] });
      // Invalidate recipes to update task counts
      queryClient.invalidateQueries({ queryKey: ['recipes'] });
    }
  });
}

// Start a task from recipe
// Hook to start an existing task
export function useStartTask() {
  const queryClient = useQueryClient();
  const { t } = useTranslation();
  
  return useMutation({
    mutationFn: async (taskId: string) => {
      return taskService.startTask(taskId);
    },
    onError: (error, taskId) => {
      // Default error handler - can be overridden at component level
      const errorHandler = createQueryErrorHandler(
        { action: 'start', details: { taskId }, resource: 'task' },
        t
      );
      errorHandler(error);
    },
    onSuccess: (data) => {
      // Invalidate and refetch task-related queries
      queryClient.invalidateQueries({ queryKey: ['task', data.id] });
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['taskStats'] });
      // Also invalidate task recipe to ensure UI updates properly
      queryClient.invalidateQueries({ queryKey: ['task-recipe', data.id] });
      // Invalidate recipes to update active task counts
      queryClient.invalidateQueries({ queryKey: ['recipes'] });
    }
  });
}

// Hook to create and start a new task from a recipe
export function useCreateTaskFromRecipe() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (recipeId: string) => {
      // Create and start task from recipe using the real API
      return await taskService.createTaskFromRecipe(recipeId);
    },
    onSuccess: (data) => {
      // Invalidate tasks query to refetch data
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['taskStats'] });
      // Also invalidate the specific task to ensure it's fresh
      queryClient.invalidateQueries({ queryKey: ['task', data.id] });
      // Invalidate recipes to update task counts
      queryClient.invalidateQueries({ queryKey: ['recipes'] });
    }
  });
}

// Update a task
export function useUpdateTask() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (taskUpdate: TaskUpdate) => {
      // Use task service for consistency
      
      // The API UpdateTaskRequest only accepts name, description, recipes_id, licenses_id
      // but the mock implementation accepts additional fields for testing
      const updateData: UpdateTaskRequest = {
        // Only include fields that are valid in UpdateTaskRequest
        ...(taskUpdate.recipeId && { recipes_id: parseInt(taskUpdate.recipeId) }),
      };
      
      return await taskService.updateTask(taskUpdate.id, updateData);
    },
    onSuccess: (data) => {
      // Invalidate both the tasks list and the specific task query
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['task', data.id] });
      queryClient.invalidateQueries({ queryKey: ['taskStats'] });
      // Invalidate recipes in case recipe was changed
      queryClient.invalidateQueries({ queryKey: ['recipes'] });
    }
  });
}

// Cancel a task
export function useCancelTask() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (taskId: string) => {
      // Use task service for consistency
      return await taskService.stopTask(taskId);
    },
    onSuccess: (data) => {
      // Invalidate both the tasks list and the specific task query
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['task', data.id] });
      queryClient.invalidateQueries({ queryKey: ['taskStats'] });
      // Invalidate recipes to update active task counts
      queryClient.invalidateQueries({ queryKey: ['recipes'] });
    }
  });
}

// Delete a task
export function useDeleteTask() {
  const queryClient = useQueryClient();
  const { t } = useTranslation();
  
  return useMutation({
    mutationFn: async (taskId: string) => {
      // Use task service for consistency
      await taskService.deleteTask(taskId);
      return taskId;
    },
    onError: (error, taskId) => {
      // Default error handler - can be overridden at component level
      const errorHandler = createQueryErrorHandler(
        { action: 'delete', details: { taskId }, resource: 'task' },
        t
      );
      errorHandler(error);
    },
    onSuccess: () => {
      // Invalidate the tasks query to refetch data
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['taskStats'] });
      // Invalidate recipes to update task counts
      queryClient.invalidateQueries({ queryKey: ['recipes'] });
    }
  });
}

// Stop a running task
export function useStopTask() {
  const queryClient = useQueryClient();
  const { t } = useTranslation();
  
  return useMutation({
    mutationFn: async (taskId: string) => {
      // Use task service for consistency
      return await taskService.stopTask(taskId);
    },
    onError: (error, taskId) => {
      // Default error handler - can be overridden at component level
      const errorHandler = createQueryErrorHandler(
        { action: 'stop', details: { taskId }, resource: 'task' },
        t
      );
      errorHandler(error);
    },
    onSuccess: (data) => {
      // Invalidate both the tasks list and the specific task query
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['task', data.id] });
      queryClient.invalidateQueries({ queryKey: ['taskStats'] });
      // Also invalidate task recipe to ensure UI updates properly
      queryClient.invalidateQueries({ queryKey: ['task-recipe', data.id] });
      // Invalidate recipes to update active task counts
      queryClient.invalidateQueries({ queryKey: ['recipes'] });
    }
  });
}

// Download task results
export function useDownloadTaskResults() {
  return useMutation({
    mutationFn: async ({ taskId, taskName }: { taskId: string; taskName: string }) => {
      // Use the task service to download results
      const { blob, filename } = await taskService.downloadTaskResults(taskId);
      return { blob, filename, taskId, taskName };
    },
    onSuccess: ({ blob, filename, taskId }) => {
      // Create download link from blob
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      
      // Use filename from API response if available, otherwise use taskId with .xlsx extension
      link.download = filename || `${taskId}_result.xlsx`;

      // Trigger download
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      // Clean up
      URL.revokeObjectURL(url);
    },
  });
}