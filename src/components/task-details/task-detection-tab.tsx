import React, { useMemo } from 'react';

import { UnifiedDetectionViewer } from '@/components/detection/UnifiedDetectionViewer';
import type { Task } from '@/types/task';
import type { TaskType } from '@/types/recipe';

interface TaskDetectionTabProps {
  task: Task;
  taskType?: TaskType;
  isRecipeLoading?: boolean;
  // Task control props
  onStart?: () => void;
  onStop?: () => void;
  onRestart?: () => void;
  isStarting?: boolean;
  isStopping?: boolean;
  isRestarting?: boolean;
  getStatusColor?: () => string;
}

// Helper function to construct WebSocket URL
const getDetectionWebSocketUrl = (task: Task): string | null => {
  if (task.container_port) {
    const baseIp = import.meta.env.WS_BASE_IP || '192.168.2.174';
    const wsPath = import.meta.env.WS_PATH || '/ws';
    const url = `ws://${baseIp}:${task.container_port}${wsPath}`;
    return url;
  }

  // No WebSocket URL available if no container_port
  return null;
};

export const TaskDetectionTab: React.FC<TaskDetectionTabProps> = ({
  task,
  taskType,
  isRecipeLoading = false,
  onStart,
  onStop,
  onRestart,
  isStarting = false,
  isStopping = false,
  isRestarting = false,
  getStatusColor,
}) => {
  // Memoize WebSocket URL to prevent excessive recalculation
  // Must be called before any conditional returns to follow React's rules of hooks
  const wsUrl = useMemo(() => {
    return getDetectionWebSocketUrl(task);
  }, [task.container_port, task.id]); // Only recalculate when container_port or task id changes

  // Don't show loading state here since it's handled at the parent level
  // This prevents double loading indicators

  // If recipe is still loading, return null to prevent rendering incomplete UI
  if (isRecipeLoading) {
    return null;
  }

  // Always pass through to UnifiedDetectionViewer
  // It will handle the appropriate placeholder states based on task status
  // If wsUrl is null, UnifiedDetectionViewer will show appropriate messages

  return (
    <UnifiedDetectionViewer
      wsUrl={wsUrl}
      taskType={taskType}
      // Task control props
      taskStatus={task.status}
      taskProgress={task.progress}
      getStatusColor={getStatusColor}
      onStart={onStart}
      onStop={onStop}
      onRestart={onRestart}
      isStarting={isStarting}
      isStopping={isStopping}
      isRestarting={isRestarting}
    />
  );
};
