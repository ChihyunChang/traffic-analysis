import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';

import { taskService } from '@/lib/api/task-service';
import type { TaskPaginationParams, TasksResponse } from '@/types/api';
import type { Task as UITask } from '@/types/task';

interface UseTaskListPollingOptions {
  enabled?: boolean;
  pollingInterval?: number;
  tasks?: UITask[];
  params?: TaskPaginationParams; // Query parameters for the paginated tasks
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
      intervalRef.current = setInterval(async () => {
        console.log(`Polling ${runningTasks.length} running tasks for status updates`);

        try {
          // Fetch status with progress for each running task
          const statusPromises = runningTasks.map(async (task) => {
            try {
              const statusData = await taskService.getTaskStatus(String(task.id));
              console.log(`Task ${task.id} status update:`, statusData);

              // Parse progress from "70/100" format to percentage
              let progressValue = 0;
              if (statusData.progress) {
                if (typeof statusData.progress === 'string' && statusData.progress.includes('/')) {
                  const [current, total] = statusData.progress.split('/').map(Number);
                  progressValue = total > 0 ? (current / total) * 100 : 0;
                } else if (typeof statusData.progress === 'number') {
                  progressValue = statusData.progress;
                }
              }

              // Normalize status
              let normalizedStatus = task.status;
              if (statusData.status) {
                const apiStatus = statusData.status.toLowerCase().replace(/\s+/g, '_');
                switch (apiStatus) {
                  case 'not_started':
                  case 'not_start':
                  case 'notstarted':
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
                  case 'error':
                    normalizedStatus = 'failed';
                    break;
                  case 'completed':
                  case 'complete':
                  case 'finished':
                  case 'done':
                    normalizedStatus = 'completed';
                    break;
                  default:
                    console.warn(`Unknown task status from API: "${statusData.status}"`);
                    break;
                }
              }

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
          });

          const statusUpdates = await Promise.all(statusPromises);

          // Update task list cache with progress data
          statusUpdates.forEach((update) => {
            if (update) {
              // Update both tasks queries (paginated and regular)
              queryClient.setQueryData(
                ['tasks', 'paginated', params],
                (oldData: TasksResponse | undefined) => {
                  if (!oldData) return oldData;

                  // Update the task in the results array
                  const updatedResults =
                    oldData.results?.map((task) => {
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

              // Also update regular tasks cache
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

              // Also update individual task cache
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
          });
        } catch (error) {
          console.error('Error during task list polling:', error);
          // Fallback to invalidation if direct updates fail
          queryClient.invalidateQueries({ queryKey: ['tasks'] });
        }

        // Always invalidate task stats
        queryClient.invalidateQueries({ queryKey: ['taskStats'] });
      }, pollingInterval);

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
  }, [enabled, pollingInterval, tasks, queryClient]);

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
