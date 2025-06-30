import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';

import { taskService } from '@/lib/api/task-service';
import type { ErrorContext } from '@/lib/errors/error-handler';
import { handleError } from '@/lib/errors/error-handler';
import type { Task } from '@/types/task';

interface UseTaskStatusPollingOptions {
  taskId: string;
  enabled?: boolean;
  onStatusChange?: (newStatus: Task['status'], prevStatus: Task['status']) => void;
  onTaskFailure?: (taskId: string, error: unknown) => void;
  pollingInterval?: number;
  maxRetries?: number;
}

const ACTIVE_STATUSES: Task['status'][] = ['pending', 'running'];
const TERMINAL_STATUSES: Task['status'][] = ['completed', 'failed', 'stopped'];

export function useTaskStatusPolling({
  taskId,
  enabled = true,
  onStatusChange,
  onTaskFailure,
  pollingInterval = 3000, // 3 seconds default
  maxRetries = 3,
}: UseTaskStatusPollingOptions) {
  const queryClient = useQueryClient();
  const previousStatusRef = useRef<Task['status'] | null>(null);
  const retryCountRef = useRef(0);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const { t } = useTranslation();

  useEffect(() => {
    if (!enabled || !taskId) {
      // Clear existing interval if disabled
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      return;
    }

    const checkStatus = async () => {
      try {
        // Get detailed status with progress from the status endpoint
        const statusData = await taskService.getTaskStatus(taskId);
        
        // Get the current task from cache without refetching
        const currentTask = queryClient.getQueryData<Task>(['task', taskId]);

        if (currentTask && statusData) {
          // Parse progress from "70/100" format to percentage
          let progressValue = 0;
          if (statusData.progress) {
            if (typeof statusData.progress === 'string' && statusData.progress.includes('/')) {
              // Handle "70/100" format
              const [current, total] = statusData.progress.split('/').map(Number);
              progressValue = total > 0 ? (current / total) * 100 : 0;
            } else if (typeof statusData.progress === 'number') {
              progressValue = statusData.progress;
            }
          }
          
          // Normalize status to lowercase with underscores
          let normalizedStatus = currentTask.status;
          if (statusData.status) {
            const apiStatus = statusData.status.toLowerCase().trim().replace(/\s+/g, '_');
            switch (apiStatus) {
              case 'not_started':
                normalizedStatus = 'not_started'; 
                break;
              case 'pending': 
                normalizedStatus = 'pending'; 
                break;
              case 'running':
                normalizedStatus = 'running'; 
                break;
              case 'stopped':
                normalizedStatus = 'stopped'; 
                break;
              case 'failed': 
                normalizedStatus = 'failed'; 
                break;
              case 'completed':
                normalizedStatus = 'completed'; 
                break;
              default: 
                console.warn(`Unknown task status from API: "${statusData.status}", keeping current status: "${currentTask.status}"`);
                break;
            }
          }
          
          // Update task with progress data from status endpoint
          let taskWithProgress = {
            ...currentTask,
            message: statusData.message || currentTask.message,
            progress: progressValue !== undefined ? progressValue : currentTask.progress,
            status: normalizedStatus,
          };

          // If task is running and we don't have container_port, fetch full task details
          if (normalizedStatus === 'running' && !currentTask.container_port) {
            try {
              const fullTaskDetails = await taskService.getTask(taskId);
              taskWithProgress = {
                ...fullTaskDetails,
                message: statusData.message || fullTaskDetails.message,
                progress: progressValue !== undefined ? progressValue : fullTaskDetails.progress,
                status: normalizedStatus,
              };
            } catch (error) {
              console.warn('Failed to fetch full task details:', error);
            }
          }

          // Update the task in cache with progress data
          queryClient.setQueryData(['task', taskId], taskWithProgress);
          
          // Check if status changed
          if (previousStatusRef.current && 
              previousStatusRef.current !== taskWithProgress.status) {
            
            // Status changed, trigger callback
            onStatusChange?.(taskWithProgress.status, previousStatusRef.current);
            
            // If task failed, trigger the failure callback with API error message
            if (taskWithProgress.status === 'failed') {
              const errorMessage = statusData.message || 'Task execution failed';
              onTaskFailure?.(taskId, new Error(errorMessage));
              
              // Also show error notification with the API message
              const errorContext: ErrorContext = {
                action: 'execute task',
                details: { errorMessage, taskId },
                resource: 'task'
              };
              
              handleError(new Error(errorMessage), errorContext, {
                showNotification: true,
                t
              });
            }
            
            // Also invalidate related queries to update other parts of UI
            queryClient.invalidateQueries({ queryKey: ['tasks'] });
            queryClient.invalidateQueries({ queryKey: ['taskStats'] });
            
            // Only invalidate task-recipe if status changed to completed (recipe might be available now)
            if (taskWithProgress.status === 'completed') {
              queryClient.invalidateQueries({ queryKey: ['task-recipe', taskId] });
            }
          }

          // Update previous status
          previousStatusRef.current = taskWithProgress.status;

          // Reset retry count on success
          retryCountRef.current = 0;

          // Check if we should stop polling
          if (TERMINAL_STATUSES.includes(taskWithProgress.status)) {
            if (intervalRef.current) {
              clearInterval(intervalRef.current);
              intervalRef.current = null;
            }
          }
        }
      } catch (error) {
        // Ignore cancellation errors - these are expected when queries are invalidated
        if (error instanceof Error && error.name === 'CancelledError') {
          // Silently ignore cancelled requests (happens when component unmounts)
          return;
        }
        
        // Handle non-cancellation errors
        if (!(error instanceof Error && error.message.includes('cancelled'))) {
          const errorContext: ErrorContext = {
            action: 'check task status',
            details: { taskId },
            resource: 'task'
          };
          
          // Use error handler to display notification
          handleError(error, errorContext, {
            onRetry: () => { checkStatus(); },
            showNotification: true,
            t
          });
        }
        
        retryCountRef.current += 1;
        
        // Stop polling after max retries
        if (retryCountRef.current >= maxRetries && intervalRef.current) {
          clearInterval(intervalRef.current);
          intervalRef.current = null;
          
          // Notify about polling failure
          const maxRetriesError = new Error(`Failed to get task status after ${maxRetries} retries`);
          handleError(maxRetriesError, {
            action: 'poll task status',
            details: { maxRetries, taskId },
            resource: 'task'
          }, {
            showNotification: true,
            t
          });
        }
      }
    };

    // Initial status check
    checkStatus();

    // Start polling interval only if not already running
    if (!intervalRef.current) {
      intervalRef.current = setInterval(checkStatus, pollingInterval);
    }

    // Cleanup function
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [taskId, enabled, pollingInterval, maxRetries, onStatusChange, onTaskFailure, queryClient, t]);

  // Return utility functions
  return {
    refetchStatus: () => {
      queryClient.invalidateQueries({ queryKey: ['task', taskId] });
    },
  };
}

// Helper hook for simpler usage
export function useTaskAutoRefresh(task: Task | undefined) {
  const shouldPoll = task && ACTIVE_STATUSES.includes(task.status);
  
  useTaskStatusPolling({
    enabled: shouldPoll,
    onStatusChange: () => {
    },
    taskId: String(task?.id || ''),
  });
}