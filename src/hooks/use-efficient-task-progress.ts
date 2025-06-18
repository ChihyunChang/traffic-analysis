import { useCallback, useEffect, useRef, useState } from 'react';

import type { Task } from '@/types/task';

interface ProgressUpdate {
  taskId: string;
  progress: number;
  timestamp: number;
}

interface UseEfficientTaskProgressOptions {
  tasks: Task[];
  pollingInterval?: number;
  throttleMs?: number;
  enableOptimizations?: boolean;
}

/**
 * Hook for efficiently managing task progress updates
 * Features:
 * - Batched updates to reduce re-renders
 * - Throttled polling to prevent excessive API calls  
 * - Memoized progress values to avoid unnecessary updates
 * - Automatic cleanup on unmount
 */
export function useEfficientTaskProgress({
  tasks,
  pollingInterval: _pollingInterval = 3000,
  throttleMs = 100,
  enableOptimizations = true,
}: UseEfficientTaskProgressOptions) {
  const [progressMap, setProgressMap] = useState<Map<string, number>>(new Map());
  const [lastUpdateTime, setLastUpdateTime] = useState<number>(Date.now());
  const pendingUpdatesRef = useRef<Map<string, ProgressUpdate>>(new Map());
  const throttleTimerRef = useRef<NodeJS.Timeout | null>(null);
  const isUnmountedRef = useRef(false);

  // Batch progress updates to prevent excessive re-renders
  const batchProgressUpdates = useCallback(() => {
    if (isUnmountedRef.current || pendingUpdatesRef.current.size === 0) {
      return;
    }

    const updates = new Map(pendingUpdatesRef.current);
    pendingUpdatesRef.current.clear();

    setProgressMap(prev => {
      const newMap = new Map(prev);
      let hasChanges = false;

      updates.forEach((update, taskId) => {
        const currentProgress = prev.get(taskId) || 0;
        const newProgress = update.progress;
        
        // Only update if progress has actually changed (optimization)
        if (Math.abs(currentProgress - newProgress) >= 0.1) {
          newMap.set(taskId, newProgress);
          hasChanges = true;
        }
      });

      return hasChanges ? newMap : prev;
    });

    setLastUpdateTime(Date.now());
  }, []);

  // Throttled update function
  const throttledUpdate = useCallback((taskId: string, progress: number) => {
    if (!enableOptimizations) {
      setProgressMap(prev => new Map(prev).set(taskId, progress));
      return;
    }

    pendingUpdatesRef.current.set(taskId, {
      progress,
      taskId,
      timestamp: Date.now(),
    });

    if (throttleTimerRef.current) {
      clearTimeout(throttleTimerRef.current);
    }

    throttleTimerRef.current = setTimeout(batchProgressUpdates, throttleMs);
  }, [batchProgressUpdates, throttleMs, enableOptimizations]);

  // Get progress for a specific task with memoization
  const getTaskProgress = useCallback((taskId: string): number => {
    return progressMap.get(taskId) || 0;
  }, [progressMap]);

  // Update progress for multiple tasks at once
  const updateTasksProgress = useCallback((updates: Array<{ taskId: string; progress: number }>) => {
    if (!enableOptimizations) {
      setProgressMap(prev => {
        const newMap = new Map(prev);
        updates.forEach(({ taskId, progress }) => {
          newMap.set(taskId, progress);
        });
        return newMap;
      });
      return;
    }

    updates.forEach(({ taskId, progress }) => {
      throttledUpdate(taskId, progress);
    });
  }, [throttledUpdate, enableOptimizations]);

  // Initialize progress map from tasks
  useEffect(() => {
    const initialProgress = new Map<string, number>();
    tasks.forEach(task => {
      if (task.progress !== undefined) {
        initialProgress.set(String(task.id), task.progress);
      }
    });
    setProgressMap(initialProgress);
  }, [tasks]);

  // Cleanup on unmount
  useEffect(() => {
    isUnmountedRef.current = false;
    
    return () => {
      isUnmountedRef.current = true;
      if (throttleTimerRef.current) {
        clearTimeout(throttleTimerRef.current);
        throttleTimerRef.current = null;
      }
    };
  }, []);

  // Auto-flush pending updates before component unmounts
  useEffect(() => {
    return () => {
      if (pendingUpdatesRef.current.size > 0) {
        batchProgressUpdates();
      }
    };
  }, [batchProgressUpdates]);

  return {
    getTaskProgress,
    lastUpdateTime,
    // Performance metrics for debugging
pendingUpdatesCount: pendingUpdatesRef.current.size,
    
progressMap,
    
throttledUpdate,
    
    updateTasksProgress,
  };
}

// Hook for individual task progress with optimizations
export function useTaskProgress(task: Task, options?: { 
  enableSmoothing?: boolean;
  smoothingFactor?: number;
}) {
  const [smoothedProgress, setSmoothedProgress] = useState(task.progress || 0);
  const [isAnimating, setIsAnimating] = useState(false);
  const animationFrameRef = useRef<number | null>(null);
  const lastProgressRef = useRef(task.progress || 0);

  const enableSmoothing = options?.enableSmoothing ?? true;
  const smoothingFactor = options?.smoothingFactor ?? 0.1;

  // Smooth progress animation
  useEffect(() => {
    if (!enableSmoothing || task.progress === undefined) {
      setSmoothedProgress(task.progress || 0);
      return;
    }

    const targetProgress = task.progress;
    const currentProgress = lastProgressRef.current;

    if (Math.abs(targetProgress - currentProgress) < 0.1) {
      return; // Skip animation for tiny changes
    }

    setIsAnimating(true);

    const animate = () => {
      setSmoothedProgress(current => {
        const diff = targetProgress - current;
        const step = diff * smoothingFactor;
        
        if (Math.abs(diff) < 0.1) {
          setIsAnimating(false);
          lastProgressRef.current = targetProgress;
          return targetProgress;
        }

        const newProgress = current + step;
        animationFrameRef.current = requestAnimationFrame(animate);
        return newProgress;
      });
    };

    animationFrameRef.current = requestAnimationFrame(animate);

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
        animationFrameRef.current = null;
      }
      setIsAnimating(false);
    };
  }, [task.progress, enableSmoothing, smoothingFactor]);

  return {
    isAnimating,
    progress: smoothedProgress,
    rawProgress: task.progress || 0,
  };
}