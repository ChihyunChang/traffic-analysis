import {
  ActionIcon,
  Alert,
  Badge,
  Box,
  Button,
  Card,
  Center,
  Divider,
  Grid,
  Group,
  Loader,
  Paper,
  Progress,
  RingProgress,
  Stack,
  Text,
  Timeline,
  Title,
  Tooltip,
  useComputedColorScheme,
  useMantineTheme,
} from "@mantine/core";
import { useEffect,useState } from "react";
import { useTranslation } from "react-i18next";

import { Icons } from "@/components/icons";
import { TaskStreamViewer } from "@/components/task-control/task-stream-viewer";
import { useTaskWebSocket } from "@/hooks/use-task-websocket";
import { formatDistanceToNow } from "@/lib/utils";
import type { Task } from "@/types/task";
import type { TaskLog } from "@/types/task-websocket";

interface TaskControlPanelProps {
  task: Task;
  onStart: () => Promise<void>;
  onStop: () => Promise<void>;
  onRestart: () => Promise<void>;
  isStarting?: boolean;
  isStopping?: boolean;
  isRestarting?: boolean;
  websocketUrl?: string;
  demoMode?: boolean;
}


export function TaskControlPanel({
  task,
  onStart,
  onStop,
  onRestart,
  isStarting = false,
  isStopping = false,
  isRestarting = false,
  websocketUrl,
  demoMode = false,
}: TaskControlPanelProps) {
  const { t } = useTranslation('common');
  const theme = useMantineTheme();
  const computedColorScheme = useComputedColorScheme();
  const isDark = computedColorScheme === 'dark';
  const [isExpanded, setIsExpanded] = useState(true);

  // Use WebSocket hook for real-time updates (logs and progress)
  const {
    state: wsState,
    progress,
    logs,
    connect,
    disconnect,
    clearLogs,
  } = useTaskWebSocket({
    taskId: task.id,
    url: websocketUrl || '',
  });

  const wsConnected = wsState === 'connected';

  // Handle task status changes for data websocket
  useEffect(() => {
    if (task.status === "running" && websocketUrl) {
      connect();
    } else if (task.status !== "running") {
      disconnect();
    }

    return () => {
      disconnect();
    };
  }, [task.status, websocketUrl]);

  const formatETA = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    
    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    } else if (minutes > 0) {
      return `${minutes}m ${secs}s`;
    }
    return `${secs}s`;
  };

  const getStatusColor = () => {
    switch (task.status) {
      case "running": return "blue";
      case "completed": return "green";
      case "failed": return "red";
      case "stopped": return "yellow";
      default: return "gray";
    }
  };

  const getLogIcon = (type: TaskLog["type"]) => {
    switch (type) {
      case "info": return <Icons.InfoCircle size={14} />;
      case "warning": return <Icons.AlertTriangle size={14} />;
      case "error": return <Icons.AlertCircle size={14} />;
      case "success": return <Icons.Check size={14} />;
    }
  };

  const getLogColor = (type: TaskLog["type"]) => {
    switch (type) {
      case "info": return "blue";
      case "warning": return "yellow";
      case "error": return "red";
      case "success": return "green";
    }
  };

  return (
    <Stack gap="lg">

      {/* Progress & Metrics */}
      {task.status === "running" && progress && (
        <Card p="lg" radius="md" withBorder>
          <Group justify="space-between" mb="md">
            <Title order={4}>{t('taskControl.processingProgress')}</Title>
            <ActionIcon
              variant="subtle"
              onClick={() => setIsExpanded(!isExpanded)}
            >
              {isExpanded ? <Icons.ChevronUp size={16} /> : <Icons.ChevronDown size={16} />}
            </ActionIcon>
          </Group>
          
          {isExpanded && (
            <>
              {/* Main Progress Bar */}
              <Box mb="xl">
                <Group justify="space-between" mb="xs">
                  <Text size="sm" fw={500}>{t('taskControl.overallProgress')}</Text>
                  <Text size="sm" fw={500}>{progress.progress.toFixed(1)}%</Text>
                </Group>
                <Progress
                  value={progress.progress}
                  size="xl"
                  radius="xl"
                  color="blue"
                  animated
                />
                <Group justify="space-between" mt="xs">
                  <Text size="xs" c="dimmed">
                    {t('taskControl.frame', { current: progress.currentFrame, total: progress.totalFrames })}
                  </Text>
                  <Text size="xs" c="dimmed">
                    {t('taskControl.performance', { fps: progress.fps.toFixed(1), speed: progress.processingSpeed.toFixed(1) })}
                  </Text>
                </Group>
              </Box>

              <Divider mb="md" />

              {/* Resource Usage */}
              <Grid gutter="md" mb="md">
                <Grid.Col span={4}>
                  <Paper p="sm" radius="md" withBorder>
                    <Text size="xs" c="dimmed" mb={4}>{t('taskControl.cpuUsage')}</Text>
                    <Center>
                      <RingProgress
                        size={80}
                        thickness={8}
                        sections={[{ color: "blue", value: progress.cpuUsage }]}
                        label={
                          <Text size="sm" fw={700} ta="center">
                            {Math.round(progress.cpuUsage)}%
                          </Text>
                        }
                      />
                    </Center>
                  </Paper>
                </Grid.Col>
                
                <Grid.Col span={4}>
                  <Paper p="sm" radius="md" withBorder>
                    <Text size="xs" c="dimmed" mb={4}>{t('taskControl.memory')}</Text>
                    <Center>
                      <RingProgress
                        size={80}
                        thickness={8}
                        sections={[{ color: "green", value: progress.memoryUsage }]}
                        label={
                          <Text size="sm" fw={700} ta="center">
                            {Math.round(progress.memoryUsage)}%
                          </Text>
                        }
                      />
                    </Center>
                  </Paper>
                </Grid.Col>
                
                <Grid.Col span={4}>
                  <Paper p="sm" radius="md" withBorder>
                    <Text size="xs" c="dimmed" mb={4}>{t('taskControl.gpuUsage')}</Text>
                    <Center>
                      <RingProgress
                        size={80}
                        thickness={8}
                        sections={[{ color: "orange", value: progress.gpuUsage }]}
                        label={
                          <Text size="sm" fw={700} ta="center">
                            {Math.round(progress.gpuUsage)}%
                          </Text>
                        }
                      />
                    </Center>
                  </Paper>
                </Grid.Col>
              </Grid>

              {/* Detection Counts */}
              <Paper p="md" radius="md" withBorder>
                <Text size="sm" fw={500} mb="sm">{t('taskControl.objectsDetected')}</Text>
                <Grid gutter="xs">
                  {Object.entries(progress.detections).map(([type, count]) => (
                    <Grid.Col span={6} key={type}>
                      <Group justify="space-between">
                        <Text size="sm" tt="capitalize">{type}:</Text>
                        <Badge variant="light">{count}</Badge>
                      </Group>
                    </Grid.Col>
                  ))}
                </Grid>
              </Paper>
            </>
          )}
        </Card>
      )}

      {/* Video Stream */}
      {(websocketUrl || demoMode) && (
        <TaskStreamViewer
          taskId={task.id}
          websocketUrl={websocketUrl}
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
          wsConnected={wsConnected}
          progress={progress}
          formatETA={formatETA}
          getStatusColor={getStatusColor}
        />
      )}

      {/* Activity Logs */}
      {task.status === "running" && logs.length > 0 && (
        <Card p="lg" radius="md" withBorder>
          <Group justify="space-between" mb="md">
            <Title order={4}>{t('taskControl.activityLog')}</Title>
            <Tooltip label={t('taskControl.clearLogs')}>
              <ActionIcon
                variant="subtle"
                onClick={clearLogs}
              >
                <Icons.Trash size={16} />
              </ActionIcon>
            </Tooltip>
          </Group>
          
          <Paper
            p="sm"
            radius="md"
            style={{
              backgroundColor: isDark ? theme.colors.dark?.[7] || theme.colors.gray[8] : theme.colors.gray[0],
              maxHeight: 300,
              overflow: "auto",
            }}
          >
            <Timeline
              active={-1}
              bulletSize={20}
              lineWidth={2}
            >
              {logs.slice(0, 10).map((log) => (
                <Timeline.Item
                  key={log.id}
                  bullet={getLogIcon(log.type)}
                  color={getLogColor(log.type)}
                  title={
                    <Group gap="xs">
                      <Text size="sm" fw={500}>{log.message}</Text>
                      {log.details && (
                        <Badge size="xs" variant="light">
                          Frame {log.details.frame as number}
                        </Badge>
                      )}
                    </Group>
                  }
                >
                  <Text size="xs" c="dimmed">
                    {new Date(log.timestamp).toLocaleTimeString()}
                  </Text>
                </Timeline.Item>
              ))}
            </Timeline>
          </Paper>
        </Card>
      )}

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