import { Badge, Group, Progress, Stack, Text } from '@mantine/core';
import React from 'react';
import { useTranslation } from 'react-i18next';

import type { TaskStatus } from '@/lib/validator/task';

// Define Task interface
interface Task {
  id: string | number;
  name: string;
  status: TaskStatus;
  progress?: number;
}

interface TaskProgressDisplayProps {
  task: Task;
  compact?: boolean;
  showBadge?: boolean;
}

// Memoized component to prevent unnecessary re-renders
export const TaskProgressDisplay = React.memo<TaskProgressDisplayProps>(
  ({ task, compact = false, showBadge = true }) => {
    const { t } = useTranslation(['tasks']);

    // Use task progress directly with debugging
    const progress = task.progress || 0;

    // Get status-appropriate colors
    const getStatusColor = (status: TaskStatus) => {
      switch (status) {
        case 'completed':
          return 'green';
        case 'running':
          return 'blue';
        case 'pending':
          return 'yellow';
        case 'not_started':
          return 'gray';
        case 'failed':
          return 'red';
        case 'stopped':
          return 'orange';
        default:
          return 'gray';
      }
    };

    const statusColor = getStatusColor(task.status);
    const isRunning = task.status === 'running';

    // Option 4: Vertical Stack Layout implementation
    // Only show progress bar and percentage for running tasks
    if (isRunning && progress !== undefined) {
      return (
        <Stack gap={4}>
          <Group justify="space-between" wrap="nowrap">
            {showBadge && (
              <Badge color={statusColor} variant="light" size={compact ? 'sm' : 'md'}>
                {t(`tasks:status.${task.status}`)}
              </Badge>
            )}
            <Text
              size="xs"
              fw={500}
              c={statusColor}
              style={{
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {Math.round(progress)}%
            </Text>
          </Group>
          <Progress
            value={progress}
            color={statusColor}
            size="xs"
            radius="xl"
            animated={true}
            aria-label={`Task progress: ${progress}%`}
          />
        </Stack>
      );
    }

    // For all other statuses, just show the badge
    return showBadge ? (
      <Badge color={statusColor} variant="light" size={compact ? 'sm' : 'md'}>
        {t(`tasks:status.${task.status}`)}
      </Badge>
    ) : null;
  }
);

TaskProgressDisplay.displayName = 'TaskProgressDisplay';
