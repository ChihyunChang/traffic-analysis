import {
  Alert,
  Stack,
} from "@mantine/core";
import { useTranslation } from "react-i18next";

import { Icons } from "@/components/icons";
import { TaskStreamViewer } from "@/components/task-control/task-stream-viewer";
import type { Task } from "@/types/task";

interface TaskControlPanelProps {
  task: Task;
  taskType?: 'train_detection' | 'traffic_statistics';
  onStart: () => Promise<void>;
  onStop: () => Promise<void>;
  onRestart: () => Promise<void>;
  isStarting?: boolean;
  isStopping?: boolean;
  isRestarting?: boolean;
  demoMode?: boolean;
}


export function TaskControlPanel({
  task,
  taskType,
  onStart,
  onStop,
  onRestart,
  isStarting = false,
  isStopping = false,
  isRestarting = false,
  demoMode = false,
}: TaskControlPanelProps) {
  const { t } = useTranslation('common');

  const getStatusColor = () => {
    switch (task.status) {
      case "running": return "blue";
      case "completed": return "green";
      case "failed": return "red";
      case "stopped": return "yellow";
      default: return "gray";
    }
  };


  return (
    <Stack gap="lg">


      {/* Video Stream */}
      <TaskStreamViewer
        isTaskRunning={task.status === "running"}
        maxHeight="500px"
        demoMode={demoMode}
        onStart={onStart}
        onStop={onStop}
        onRestart={onRestart}
        taskStatus={task.status}
        isStarting={isStarting}
        isStopping={isStopping}
        isRestarting={isRestarting}
        taskStartedAt={task.startedAt || task.createdAt}
        getStatusColor={getStatusColor}
        taskProgress={task.progress}
        taskId={String(task.id)}
        taskType={taskType || (task.resultType as 'train_detection' | 'traffic_statistics' | undefined)}
      />

      {/* Activity logs will be added when needed */}

      {/* Error State */}
      {task.status === "failed" && task.error && (
        <Alert
          icon={<Icons.AlertCircle size={16} />}
          title={t('taskControl.taskFailed')}
          color="red"
          variant="light"
        >
          {task.error}
        </Alert>
      )}
    </Stack>
  );
}