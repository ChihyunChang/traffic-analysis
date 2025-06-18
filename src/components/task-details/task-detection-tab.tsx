import { Center, Loader, Stack, Text } from '@mantine/core';
import React from 'react';

import { UnifiedDetectionViewer } from '@/components/detection/UnifiedDetectionViewer';
import { Icons } from '@/components/icons';
import type { Recipe } from '@/types/recipe';
import type { Task } from '@/types/task';

interface TaskDetectionTabProps {
  task: Task;
  recipe?: Recipe | null;
  isRecipeLoading?: boolean;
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
}) => {
  // Show loading state while recipe is loading
  if (isRecipeLoading) {
    return (
      <Center h={400}>
        <Loader size="md" />
      </Center>
    );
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
  const supportsDetection = taskType.startsWith('train_detection') || taskType.startsWith('traffic_statistics');

  if (!supportsDetection) {
    return (
      <Center h={400}>
        <Stack align="center" gap="sm">
          <Icons.Eye size={48} style={{ opacity: 0.3 }} />
          <Text size="sm" c="dimmed" ta="center">
            This task type does not support real-time detection
          </Text>
          <Text size="xs" c="dimmed" ta="center">
            Detection features are available for train detection and traffic statistics tasks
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
    />
  );
};