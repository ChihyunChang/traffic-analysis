import { useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';

import type { PaginatedResponse } from '@/types/pagination';
import type { Task } from '@/types/task';

// Type for the tasks array query data
type TasksQueryData = Task[];

// Type for the paginated tasks query data
type PaginatedTasksQueryData = PaginatedResponse<Task>;

export function useOptimisticTaskUpdate() {
  const queryClient = useQueryClient();

  const updateTaskOptimistically = useCallback(
    (taskId: string | number, updater: (task: Task) => Partial<Task>) => {
      // Update in task list (array format) - handles queries with filters too
      queryClient.setQueriesData<TasksQueryData>(
        { exact: false, queryKey: ['tasks'] },
        (oldData) => {
          if (!oldData || !Array.isArray(oldData)) return oldData;

          return oldData.map((task) => (task.id === taskId ? { ...task, ...updater(task) } : task));
        }
      );

      // Update in paginated task list
      queryClient.setQueriesData<PaginatedTasksQueryData>(
        { exact: false, queryKey: ['tasks', 'paginated'] },
        (oldData) => {
          if (!oldData || !oldData.results) return oldData;

          return {
            ...oldData,
            results: oldData.results.map((task) =>
              task.id === taskId ? { ...task, ...updater(task) } : task
            ),
          };
        }
      );

      // Update individual task query
      queryClient.setQueryData<Task>(['task', taskId], (oldTask) => {
        if (!oldTask) return oldTask;
        return { ...oldTask, ...updater(oldTask) };
      });
    },
    [queryClient]
  );

  const startTaskOptimistically = useCallback(
    (taskId: string | number) => {
      updateTaskOptimistically(taskId, () => ({
        progress: 0,
        start_time: new Date().toISOString(),
        startedAt: new Date().toISOString(),
        status: 'pending' as const,
      }));
    },
    [updateTaskOptimistically]
  );

  const stopTaskOptimistically = useCallback(
    (taskId: string | number) => {
      updateTaskOptimistically(taskId, () => ({
        completedAt: new Date().toISOString(),
        finished_time: new Date().toISOString(),
        status: 'stopped' as const,
      }));
    },
    [updateTaskOptimistically]
  );

  const updateTaskProgress = useCallback(
    (taskId: string | number, progress: number) => {
      updateTaskOptimistically(taskId, () => ({
        progress,
        status: 'running' as const,
      }));
    },
    [updateTaskOptimistically]
  );

  return {
    startTaskOptimistically,
    stopTaskOptimistically,
    updateTaskOptimistically,
    updateTaskProgress,
  };
}
