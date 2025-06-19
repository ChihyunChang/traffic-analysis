import { Center, Loader, Stack, Text } from '@mantine/core';
import React from 'react';
import { useTranslation } from 'react-i18next';

import { UnifiedDetectionViewer } from '@/components/detection/UnifiedDetectionViewer';
import { Icons } from '@/components/icons';
import type { Recipe } from '@/types/recipe';
import type { Task } from '@/types/task';

interface TaskDetectionTabProps {
  task: Task;
  recipe?: Recipe | null;
  isRecipeLoading?: boolean;
  // Task control props
  onStart?: () => Promise<void>;
  onStop?: () => Promise<void>;
  onRestart?: () => Promise<void>;
  isStarting?: boolean;
  isStopping?: boolean;
  isRestarting?: boolean;
  getStatusColor?: () => string;
}

// Helper function to construct WebSocket URL based on task type
const getDetectionWebSocketUrl = (taskType: string, taskId: string): string => {
  if (taskType.startsWith('train_detection')) {
    return `ws://192.168.2.22:6001/ws`;
  } else if (taskType.startsWith('traffic_statistics')) {
    return `ws://192.168.2.22:6002/ws`;
  }
  // Fallback URL (shouldn't reach here if properly filtered)
  return `ws://192.168.2.22:6001/ws`;
};

// Helper function to determine detection type
const getDetectionType = (taskType: string): 'train' | 'traffic' => {
  if (taskType.startsWith('train_detection')) {
    return 'train';
  } else if (taskType.startsWith('traffic_statistics')) {
    return 'traffic';
  }
  // Default fallback
  return 'train';
};

export const TaskDetectionTab: React.FC<TaskDetectionTabProps> = ({
  task,
  recipe,
  isRecipeLoading = false,
  onStart,
  onStop,
  onRestart,
  isStarting = false,
  isStopping = false,
  isRestarting = false,
  getStatusColor,
}) => {
  const { t } = useTranslation(['tasks']);
  // Don't show loading state here since it's handled at the parent level
  // This prevents double loading indicators
  
  // If recipe is still loading, return null to prevent rendering incomplete UI
  if (isRecipeLoading) {
    return null;
  }

  // Check if recipe has detection capabilities
  if (!recipe?.taskType) {
    return (
      <Center h={400}>
        <Stack align="center" gap="sm">
          <Icons.AlertCircle size={48} style={{ opacity: 0.3 }} />
          <Text size="sm" c="dimmed" ta="center">
            Recipe information not available
          </Text>
        </Stack>
      </Center>
    );
  }

  // Check if task type supports detection
  const taskType = recipe.taskType;
  const supportsDetection =
    taskType.startsWith('train_detection') || taskType.startsWith('traffic_statistics');

  if (!supportsDetection) {
    return (
      <Center h={400}>
        <Stack align="center" gap="sm">
          <Icons.Eye size={48} style={{ opacity: 0.3 }} />
          <Text size="sm" c="dimmed" ta="center">
            {t('tasks:detection.notSupported')}
          </Text>
          <Text size="xs" c="dimmed" ta="center">
            {t('tasks:detection.supportedTypes')}
          </Text>
        </Stack>
      </Center>
    );
  }

  // Construct WebSocket URL and detection type
  const wsUrl = getDetectionWebSocketUrl(taskType, String(task.id));
  const detectionType = getDetectionType(taskType);

  return (
    <UnifiedDetectionViewer
      wsUrl={wsUrl}
      detectionType={detectionType}
      taskId={String(task.id)}
      showRawData={false} // Hide raw data in production
      showDebugPanel={false} // Hide debug panel in production
      onDetectionReceived={(data) => {
        // Optional: Log detection data for debugging
        console.log('Detection received in task detail view:', {
          detectionType,
          frameIndex: data.frame_index,
          kind: data.kind,
          resultsCount: data.results?.length || 0,
          taskId: task.id,
        });
      }}
      // Task control props
      taskStatus={task.status}
      taskProgress={task.progress}
      taskStartedAt={task.startedAt || task.start_time}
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
