import { useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';

import type { Task } from '@/types/task';

export function useOptimisticTaskUpdate() {
  const queryClient = useQueryClient();

  const updateTaskOptimistically = useCallback((
    taskId: string | number,
    updater: (task: Task) => Partial<Task>
  ) => {
    // Update in task list
    queryClient.setQueryData(['tasks'], (oldData: any) => {
      if (!oldData || !oldData.items) return oldData;
      
      return {
        ...oldData,
        items: oldData.items.map((task: Task) => 
          task.id === taskId 
            ? { ...task, ...updater(task) }
            : task
        ),
      };
    });

    // Update in paginated task list
    queryClient.setQueriesData(
      { queryKey: ['tasks', 'paginated'] },
      (oldData: any) => {
        if (!oldData || !oldData.results) return oldData;
        
        return {
          ...oldData,
          results: oldData.results.map((task: Task) => 
            task.id === taskId 
              ? { ...task, ...updater(task) }
              : task
          ),
        };
      }
    );

    // Update individual task query
    queryClient.setQueryData(['task', taskId], (oldTask: Task | undefined) => {
      if (!oldTask) return oldTask;
      return { ...oldTask, ...updater(oldTask) };
    });
  }, [queryClient]);

  const startTaskOptimistically = useCallback((taskId: string | number) => {
    updateTaskOptimistically(taskId, () => ({
      progress: 0,
      start_time: new Date().toISOString(),
      startedAt: new Date().toISOString(),
      status: 'pending' as const,
    }));
  }, [updateTaskOptimistically]);

  const stopTaskOptimistically = useCallback((taskId: string | number) => {
    updateTaskOptimistically(taskId, () => ({
      completedAt: new Date().toISOString(),
      finished_time: new Date().toISOString(),
      status: 'stopped' as const,
    }));
  }, [updateTaskOptimistically]);

  const updateTaskProgress = useCallback((taskId: string | number, progress: number) => {
    updateTaskOptimistically(taskId, () => ({
      progress,
      status: 'running' as const,
    }));
  }, [updateTaskOptimistically]);

  return {
    startTaskOptimistically,
    stopTaskOptimistically,
    updateTaskOptimistically,
    updateTaskProgress,
  };
}