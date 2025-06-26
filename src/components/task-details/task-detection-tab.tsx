import React, { useEffect, useState } from 'react';

import { UnifiedDetectionViewer } from '@/components/detection/UnifiedDetectionViewer';
import type { TaskType } from '@/types/recipe';
import type { Task } from '@/types/task';

import { getPublicConfig } from '../../config';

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
  const [wsUrl, setWsUrl] = useState('');

  useEffect(() => {
    (async () => {
      const publicConfig = await getPublicConfig();
      // Only set WebSocket URL if container_port is available
      if (task.container_port) {
        setWsUrl(`ws://${publicConfig.WS_BASE_IP}:${task.container_port}/ws`);
      } else {
        setWsUrl('');
      }
    })();
  }, [task.container_port]);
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
