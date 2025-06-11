import {
  ActionIcon,
  Badge,
  Button,
  Center,
  Group,
  Loader,
  Paper,
  Stack,
  Text,
  Title,
} from "@mantine/core";
import { useComputedColorScheme,useMantineTheme } from '@mantine/core';
import { notifications } from "@mantine/notifications";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate,useParams } from "react-router-dom";

import { Icons } from "@/components/icons";
import { TaskControlPanel } from "@/components/task-control";
import { TaskStatusBadge } from "@/components/task-dashboard/task-status-badge";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";
import { taskService } from "@/lib/api/task-service";
import {
  useDeleteTask,
  useStartTask,
  useStopTask,
  useTask,
} from "@/lib/queries/task";
import { Can } from "@/lib/rbac";
import { useTaskStore } from "@/lib/store/task-store";
import { formatDistanceToNow, getTaskTypeColor } from "@/lib/utils";

export function TaskDetailsPage() {
  const { t } = useTranslation(["tasks", "common"]);
  const { taskId } = useParams<{ taskId: string }>();
  const navigate = useNavigate();
  const theme = useMantineTheme();
  const computedColorScheme = useComputedColorScheme();
  const isDark = computedColorScheme === 'dark';
  const { selectTask } = useTaskStore();
  const { data: task, isLoading, error, refetch } = useTask(taskId || "");
  const { mutate: stopTask, isPending: isStoppingTask } = useStopTask();
  const { mutate: deleteTask, isPending: isDeletingTask } = useDeleteTask();
  const { isPending: isStartingTask } = useStartTask();
  const [showStopModal, setShowStopModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  useEffect(() => {
    if (task) {
      selectTask(task.id);
    }

    return () => {
      selectTask(null);
    };
  }, [task, selectTask]);

  const handleBack = () => {
    navigate("/tasks");
  };

  const handleStartTask = async () => {
    if (!task) return;

    try {
      await taskService.startTask(task.id);
      notifications.show({
        color: "green",
        message: t("tasks:notifications.taskStartedMessage", {
          name: task.name,
        }),
        title: t("tasks:notifications.taskStarted"),
      });
      refetch();
    } catch (error) {
      notifications.show({
        color: "red",
        message:
          error instanceof Error ? error.message : t("common:errorOccurred"),
        title: t("tasks:notifications.taskStartError"),
      });
    }
  };

  const handleRestartTask = async () => {
    if (!task) return;

    try {
      // In a real implementation, this would call a restart API endpoint
      await taskService.startTask(task.id);
      notifications.show({
        color: "blue",
        message: t("tasks:details.taskRestartedMessage", { name: task.name }),
        title: t("tasks:details.taskRestarted"),
      });
      refetch();
    } catch (error) {
      notifications.show({
        color: "red",
        message:
          error instanceof Error ? error.message : t("common:errorOccurred"),
        title: t("tasks:details.restartFailed"),
      });
    }
  };

  const handleStopTask = () => {
    if (!task) return;
    setShowStopModal(true);
  };

  const confirmStopTask = () => {
    if (!task) return;
    
    stopTask(task.id, {
      onError: (error) => {
        notifications.show({
          color: "red",
          message:
            error instanceof Error
              ? error.message
              : t("common:errorOccurred"),
          title: t("tasks:notifications.taskStopError"),
        });
      },
      onSuccess: () => {
        notifications.show({
          color: "yellow",
          message: t("tasks:notifications.taskStoppedMessage", {
            name: task.name,
          }),
          title: t("tasks:notifications.taskStopped"),
        });
      },
    });
    setShowStopModal(false);
  };

  const handleDeleteTask = () => {
    if (!task) return;
    setShowDeleteModal(true);
  };

  const confirmDeleteTask = () => {
    if (!task) return;
    
    deleteTask(task.id, {
      onError: (error) => {
        notifications.show({
          color: "red",
          message:
            error instanceof Error
              ? error.message
              : t("common:errorOccurred"),
          title: t("tasks:notifications.taskDeleteError"),
        });
      },
      onSuccess: () => {
        notifications.show({
          color: "green",
          message: t("tasks:notifications.taskDeletedMessage", {
            name: task.name,
          }),
          title: t("tasks:notifications.taskDeleted"),
        });
        navigate("/tasks");
      },
    });
    setShowDeleteModal(false);
  };

  if (isLoading) {
    return (
      <div style={{ padding: "2rem" }}>
        <Center style={{ height: 300 }}>
          <Loader size="md" />
        </Center>
      </div>
    );
  }

  if (error || !task) {
    return (
      <div style={{ padding: "2rem" }}>
        <Center style={{ flexDirection: "column", height: 300 }}>
          <Text c="red" mb="md">
            {error instanceof Error ? error.message : t("tasks:taskNotFound")}
          </Text>
          <Button
            variant="outline"
            leftSection={<Icons.ArrowLeft size={16} />}
            onClick={handleBack}
          >
            {t("tasks:backToTasks")}
          </Button>
        </Center>
      </div>
    );
  }

  return (
    <div
      style={{
        margin: "0 auto",
        maxWidth: "1200px",
        minHeight: "100vh",
        padding: "1rem",
      }}
    >
      {/* Page Header */}
      <Paper
        p="lg"
        radius="md"
        withBorder
        mb="lg"
        style={{
          backgroundColor: isDark
            ? theme.colors.dark?.[8] || theme.colors.gray[9]
            : theme.white,
          borderColor: isDark
            ? theme.colors.dark?.[5] || theme.colors.gray[6]
            : theme.colors.gray[2],
        }}
      >
        <Stack gap="md">
          {/* Top Row: Navigation and Actions */}
          <Group justify="space-between" align="flex-start">
            <Group gap="md">
              <ActionIcon
                variant="subtle"
                color="gray"
                size="xl"
                onClick={handleBack}
              >
                <Icons.ArrowLeft size={24} />
              </ActionIcon>
              <div>
                <Group gap="sm" mb="xs">
                  <Title order={1} size="h2">
                    {task.name}
                  </Title>
                  <TaskStatusBadge status={task.status} size="lg" />
                </Group>
                <Group gap="md">
                  <Badge
                    size="md"
                    color={getTaskTypeColor(
                      task.resultType || "trafficStatistics"
                    )}
                    variant="light"
                  >
                    {t(`tasks:taskType.${task.resultType || "trafficStatistics"}`)}
                  </Badge>
                  <Text size="sm" c="dimmed">
                    {t("tasks:details.createdAgo", { time: formatDistanceToNow(new Date(task.createdAt)) })}
                  </Text>
                  {task.startedAt && (
                    <Text size="sm" c="dimmed">
                      • {t("tasks:details.startedAgo", { time: formatDistanceToNow(new Date(task.startedAt)) })}
                    </Text>
                  )}
                </Group>
                {task.description && (
                  <Text
                    size="sm"
                    c="dimmed"
                    mt="xs"
                    style={{ maxWidth: "600px" }}
                  >
                    {task.description}
                  </Text>
                )}
              </div>
            </Group>

            <Group gap="sm">
              {task.status === "pending" && (
                <Can perform="update" on="tasks" yes={
                  <Button
                    variant="outline"
                    leftSection={<Icons.Edit size={16} />}
                    onClick={() => navigate(`/tasks/${taskId}/edit`)}
                    size="md"
                  >
                    {t("tasks:action.edit")}
                  </Button>
                } />
              )}

              <Can perform="delete" on="tasks" yes={
                <Button
                  color="red"
                  variant="outline"
                  leftSection={<Icons.Trash size={16} />}
                  onClick={handleDeleteTask}
                  loading={isDeletingTask}
                  disabled={isDeletingTask || task.status === "running"}
                  size="md"
                >
                  {t("tasks:deleteTask")}
                </Button>
              } />
            </Group>
          </Group>

        </Stack>
      </Paper>

      {/* Task Control Panel */}
      <TaskControlPanel
        task={{
          ...task,
          resultType: task.resultType || 'trafficStatistics'
        }}
        onStart={handleStartTask}
        onStop={async () => handleStopTask()}
        onRestart={handleRestartTask}
        isStarting={isStartingTask}
        isStopping={isStoppingTask}
        isRestarting={isStartingTask}
        websocketUrl={typeof task.videoStreamUrl === 'string' ? task.videoStreamUrl : undefined}
        demoMode={!task.videoStreamUrl} // Enable demo mode when no websocket URL
      />

      {/* Stop Task Confirmation Dialog */}
      <ConfirmationDialog
        opened={showStopModal}
        onClose={() => setShowStopModal(false)}
        onConfirm={confirmStopTask}
        title={t("tasks:modals.stopTask.title")}
        message={t("tasks:modals.stopTask.message", { name: task.name })}
        confirmText={t("tasks:modals.stopTask.confirm")}
        cancelText={t("common:cancel")}
        confirmColor="orange"
        loading={isStoppingTask}
      />

      {/* Delete Task Confirmation Dialog */}
      <ConfirmationDialog
        opened={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        onConfirm={confirmDeleteTask}
        title={t("tasks:modals.deleteTask.title")}
        message={t("tasks:modals.deleteTask.message", { name: task.name })}
        confirmText={t("tasks:modals.deleteTask.confirm")}
        cancelText={t("common:cancel")}
        confirmColor="red"
        loading={isDeletingTask}
      />
    </div>
  );
}
