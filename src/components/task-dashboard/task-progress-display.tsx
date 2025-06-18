import { Badge, Box, Group, Progress, Text } from '@mantine/core';
import React from 'react';
import { useTranslation } from 'react-i18next';

import type { Task, TaskStatus } from '@/types/task';

interface TaskProgressDisplayProps {
  task: Task;
  compact?: boolean;
  showBadge?: boolean;
}

// Memoized component to prevent unnecessary re-renders
export const TaskProgressDisplay = React.memo<TaskProgressDisplayProps>(({
  task,
  compact = false,
  showBadge = true,
}) => {
  const { t } = useTranslation(['tasks']);
  
  // Use task progress directly with debugging
  const progress = task.progress || 0;

  // Get status-appropriate colors
  const getStatusColor = (status: TaskStatus) => {
    switch (status) {
      case "completed": return "green";
      case "running": return "blue";
      case "pending": return "yellow";
      case "not_started": return "gray";
      case "failed": return "red";
      case "stopped": return "orange";
      default: return "gray";
    }
  };

  const statusColor = getStatusColor(task.status);
  const isActiveTask = task.status === "running" || task.status === "pending";
  


  if (!isActiveTask && task.status !== "completed") {
    return showBadge ? (
      <Badge
        color={statusColor}
        variant="light"
        size={compact ? "sm" : "md"}
      >
        {t(`tasks:status.${task.status}`)}
      </Badge>
    ) : null;
  }

  // For completed tasks, only show the badge without progress bar
  if (task.status === "completed") {
    return showBadge ? (
      <Badge
        color={statusColor}
        variant="light"
        size={compact ? "sm" : "md"}
      >
        {t(`tasks:status.${task.status}`)}
      </Badge>
    ) : null;
  }

  return (
    <Box>
      {showBadge && (
        <Badge
          color={statusColor}
          variant="light"
          size={compact ? "sm" : "md"}
          mb={isActiveTask ? "xs" : 0}
        >
          {task.status === "pending" ? "Pending" : t(`tasks:status.${task.status}`)}
        </Badge>
      )}
      
      {isActiveTask && (
        <Box mt={compact ? 4 : 6}>
          <Progress
            value={progress}
            color={statusColor}
            size={compact ? "sm" : "md"}
            radius="md"
            animated={task.status === "running"}
            striped={task.status === "running"}
            aria-label={`Task progress: ${progress}%`}
          />
          
          {!compact && (
            <Group justify="space-between" mt={4} gap="xs">
              <Text
                size="xs"
                c="dimmed"
                style={{
                  fontSize: '10px',
                  lineHeight: 1.2,
                }}
              >
                {task.status === "running" ? "Processing" : "Queued"}
              </Text>
              <Text
                size="xs"
                fw={600}
                c={statusColor}
                style={{
                  fontSize: '10px',
                  fontVariantNumeric: 'tabular-nums',
                  lineHeight: 1.2,
                }}
              >
                {Math.round(progress)}%
              </Text>
            </Group>
          )}
          
          {compact && (
            <Text
              size="xs"
              fw={500}
              c={statusColor}
              ta="center"
              mt={2}
              style={{
                fontSize: '9px',
                fontVariantNumeric: 'tabular-nums',
                lineHeight: 1,
              }}
            >
              {Math.round(progress)}%
            </Text>
          )}
        </Box>
      )}
    </Box>
  );
});

TaskProgressDisplay.displayName = 'TaskProgressDisplay';

