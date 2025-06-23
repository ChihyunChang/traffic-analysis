import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';

import { taskService } from '@/lib/api/task-service';
import type { TaskPaginationParams, TasksResponse } from '@/types/api';
import type { Task as UITask } from '@/types/task';

// Helper types for status updates
interface TaskStatusUpdate {
  taskId: string | number;
  progress: number;
  status: string;
  message?: string;
}

interface StatusApiResponse {
  status?: string;
  progress?: string | number;
  message?: string;
}

interface UseTaskListPollingOptions {
  enabled?: boolean;
  pollingInterval?: number;
  tasks?: UITask[];
  params?: TaskPaginationParams; // Query parameters for the paginated tasks
}

// Parse progress from various formats to percentage
function parseTaskProgress(progress: string | number | undefined): number {
  if (!progress) return 0;
  
  if (typeof progress === 'string' && progress.includes('/')) {
    const [current, total] = progress.split('/').map(Number);
    return total > 0 ? (current / total) * 100 : 0;
  }
  
  if (typeof progress === 'number') {
    return progress;
  }
  
  return 0;
}

// Normalize API status to consistent format
function normalizeTaskStatus(apiStatus: string | undefined, fallbackStatus: string): string {
  if (!apiStatus) return fallbackStatus;
  
  const status = apiStatus.toLowerCase().replace(/\s+/g, '_');
  
  switch (status) {
    case 'not_started':
    case 'not_start':
    case 'notstarted':
      return 'not_started';
    case 'pending':
      return 'pending';
    case 'running':
      return 'running';
    case 'stopped':
      return 'stopped';
    case 'failed':
    case 'error':
      return 'failed';
    case 'completed':
    case 'complete':
    case 'finished':
    case 'done':
      return 'completed';
    default:
      console.warn(`Unknown task status from API: "${apiStatus}"`);
      return fallbackStatus;
  }
}

// Fetch status update for a single task
async function fetchTaskStatusUpdate(task: UITask): Promise<TaskStatusUpdate | null> {
  try {
    const statusData: StatusApiResponse = await taskService.getTaskStatus(String(task.id));
    console.log(`Task ${task.id} status update:`, statusData);

    const progressValue = parseTaskProgress(statusData.progress);
    const normalizedStatus = normalizeTaskStatus(statusData.status, task.status);

    return {
      message: statusData.message,
      progress: progressValue,
      status: normalizedStatus,
      taskId: task.id,
    };
  } catch (error) {
    console.error(`Failed to get status for task ${task.id}:`, error);
    return null;
  }
}

// Fetch status updates for all running tasks
async function fetchAllTaskStatusUpdates(runningTasks: UITask[]): Promise<TaskStatusUpdate[]> {
  const statusPromises = runningTasks.map(fetchTaskStatusUpdate);
  const statusUpdates = await Promise.all(statusPromises);
  return statusUpdates.filter((update): update is TaskStatusUpdate => update !== null);
}

// Update paginated tasks cache
function updatePaginatedTasksCache(
  update: TaskStatusUpdate,
  queryClient: ReturnType<typeof useQueryClient>,
  params: TaskPaginationParams | undefined
) {
  queryClient.setQueryData(
    ['tasks', 'paginated', params],
    (oldData: TasksResponse | undefined) => {
      if (!oldData) return oldData;

      const updatedResults = oldData.results?.map((task) => {
        if (String(task.id) === String(update.taskId)) {
          return {
            ...task,
            progress: update.progress,
            status: update.status,
          };
        }
        return task;
      }) || [];

      return {
        ...oldData,
        results: updatedResults,
      };
    }
  );
}

// Update regular tasks cache
function updateRegularTasksCache(
  update: TaskStatusUpdate,
  queryClient: ReturnType<typeof useQueryClient>
) {
  queryClient.setQueryData(['tasks'], (oldData: UITask[] | undefined) => {
    if (!oldData || !Array.isArray(oldData)) return oldData;

    return oldData.map((task: UITask) => {
      if (String(task.id) === String(update.taskId)) {
        return {
          ...task,
          progress: update.progress,
          status: update.status,
        };
      }
      return task;
    });
  });
}

// Update individual task cache
function updateIndividualTaskCache(
  update: TaskStatusUpdate,
  queryClient: ReturnType<typeof useQueryClient>
) {
  queryClient.setQueryData(
    ['task', String(update.taskId)],
    (oldTask: UITask | undefined) => {
      if (!oldTask) return oldTask;
      return {
        ...oldTask,
        progress: update.progress,
        status: update.status,
      };
    }
  );
}

// Update all task caches with status updates
function updateTaskCaches(
  statusUpdates: TaskStatusUpdate[],
  queryClient: ReturnType<typeof useQueryClient>,
  params: TaskPaginationParams | undefined
) {
  statusUpdates.forEach((update) => {
    updatePaginatedTasksCache(update, queryClient, params);
    updateRegularTasksCache(update, queryClient);
    updateIndividualTaskCache(update, queryClient);
  });
}

// Main polling function extracted from setInterval callback
async function pollTaskStatus(
  runningTasks: UITask[],
  queryClient: ReturnType<typeof useQueryClient>,
  params: TaskPaginationParams | undefined
) {
  console.log(`Polling ${runningTasks.length} running tasks for status updates`);

  try {
    const statusUpdates = await fetchAllTaskStatusUpdates(runningTasks);
    updateTaskCaches(statusUpdates, queryClient, params);
  } catch (error) {
    console.error('Error during task list polling:', error);
    // Fallback to invalidation if direct updates fail
    queryClient.invalidateQueries({ queryKey: ['tasks'] });
  }

  // Always invalidate task stats
  queryClient.invalidateQueries({ queryKey: ['taskStats'] });
}

export function useTaskListPolling({
  enabled = true,
  pollingInterval = 5000, // 5 seconds default
  tasks = [],
  params,
}: UseTaskListPollingOptions) {
  const queryClient = useQueryClient();
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    // Only poll if there are running tasks
    const runningTasks = tasks.filter((task) => task.status === 'running');
    const shouldPoll = enabled && runningTasks.length > 0;

    if (!shouldPoll) {
      // Clear existing interval if no running tasks
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      return;
    }

    // Set up polling interval for running tasks
    if (!intervalRef.current) {
      intervalRef.current = setInterval(
        () => pollTaskStatus(runningTasks, queryClient, params),
        pollingInterval
      );

      console.log(
        `Started polling for ${runningTasks.length} running tasks every ${pollingInterval}ms`
      );
    }

    // Cleanup function
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [enabled, pollingInterval, tasks, queryClient, params]);

  // Return utility functions
  return {
    isPolling: intervalRef.current !== null,
    stopPolling: () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    },
  };
}
