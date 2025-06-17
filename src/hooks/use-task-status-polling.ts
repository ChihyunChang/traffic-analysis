import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';

import { taskService } from '@/lib/api/task-service';
import type { Task } from '@/types/task';

interface UseTaskStatusPollingOptions {
  taskId: string;
  enabled?: boolean;
  onStatusChange?: (newStatus: Task['status'], prevStatus: Task['status']) => void;
  pollingInterval?: number;
  maxRetries?: number;
}

const ACTIVE_STATUSES: Task['status'][] = ['pending', 'running'];
const TERMINAL_STATUSES: Task['status'][] = ['completed', 'failed', 'stopped'];

export function useTaskStatusPolling({
  taskId,
  enabled = true,
  onStatusChange,
  pollingInterval = 3000, // 3 seconds default
  maxRetries = 3,
}: UseTaskStatusPollingOptions) {
  const queryClient = useQueryClient();
  const previousStatusRef = useRef<Task['status'] | null>(null);
  const retryCountRef = useRef(0);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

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
        console.log(`Task ${taskId} status API response:`, statusData);
        
        // Also get basic task data to update the cache
        const updatedTask = await queryClient.fetchQuery<Task>({
          queryKey: ['task', taskId],
          staleTime: 0, // Always fetch fresh data
        });

        if (updatedTask && statusData) {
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
          let normalizedStatus = updatedTask.status;
          if (statusData.status) {
            const apiStatus = statusData.status.toLowerCase().replace(/\s+/g, '_');
            switch (apiStatus) {
              case 'not_started':
              case 'not_start':
              case 'notstarted': normalizedStatus = 'not_started'; break;
              case 'pending': normalizedStatus = 'pending'; break;
              case 'running': normalizedStatus = 'running'; break;
              case 'stopped': normalizedStatus = 'stopped'; break;
              case 'failed': 
              case 'error': normalizedStatus = 'failed'; break;
              case 'completed':
              case 'complete':
              case 'finished':
              case 'done': normalizedStatus = 'completed'; break;
              default: 
                console.warn(`Unknown task status from API: "${statusData.status}", keeping current status`);
                break;
            }
          }
          
          // Update task with progress data from status endpoint
          const taskWithProgress = {
            ...updatedTask,
            progress: progressValue || updatedTask.progress || 0,
            status: normalizedStatus,
          };

          // Update the task in cache with progress data
          queryClient.setQueryData(['task', taskId], taskWithProgress);
          console.log(`Task ${taskId} updated in cache:`, { status: taskWithProgress.status, progress: taskWithProgress.progress });
          
          // Check if status changed
          if (previousStatusRef.current && 
              previousStatusRef.current !== taskWithProgress.status) {
            console.log(`Task ${taskId} status changed: ${previousStatusRef.current} -> ${taskWithProgress.status}`);
            
            // Status changed, trigger callback
            onStatusChange?.(taskWithProgress.status, previousStatusRef.current);
            
            // Also invalidate related queries to update other parts of UI
            queryClient.invalidateQueries({ queryKey: ['tasks'] });
            queryClient.invalidateQueries({ queryKey: ['taskStats'] });
            queryClient.invalidateQueries({ queryKey: ['task-recipe', taskId] });
          }

          // Update previous status
          if (!previousStatusRef.current) {
            previousStatusRef.current = taskWithProgress.status;
          } else {
            previousStatusRef.current = taskWithProgress.status;
          }

          // Reset retry count on success
          retryCountRef.current = 0;

          // Check if we should stop polling
          if (TERMINAL_STATUSES.includes(taskWithProgress.status)) {
            console.log(`Task ${taskId} reached terminal status: ${taskWithProgress.status}. Stopping polling.`);
            if (intervalRef.current) {
              clearInterval(intervalRef.current);
              intervalRef.current = null;
            }
          }
        }
      } catch (error) {
        console.error('Error polling task status:', error);
        retryCountRef.current += 1;
        
        // Stop polling after max retries
        if (retryCountRef.current >= maxRetries && intervalRef.current) {
          console.log(`Max retries (${maxRetries}) reached for task ${taskId}. Stopping polling.`);
          clearInterval(intervalRef.current);
          intervalRef.current = null;
        }
      }
    };

    // Initial status check
    checkStatus();

    // Start polling interval only if not already running
    if (!intervalRef.current) {
      intervalRef.current = setInterval(checkStatus, pollingInterval);
      console.log(`Started polling for task ${taskId} every ${pollingInterval}ms`);
    }

    // Cleanup function
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
        console.log(`Stopped polling for task ${taskId}`);
      }
    };
  }, [taskId, enabled, pollingInterval, maxRetries, onStatusChange, queryClient]);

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
    onStatusChange: (newStatus, prevStatus) => {
      console.log(`Task ${task?.id} status changed from ${prevStatus} to ${newStatus}`);
    },
    taskId: String(task?.id || ''),
  });
}