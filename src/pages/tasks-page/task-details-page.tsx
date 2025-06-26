import {
  ActionIcon,
  Badge,
  Button,
  Center,
  Group,
  Loader,
  Paper,
  Stack,
  Tabs,
  Text,
  Title,
  Tooltip,
  useComputedColorScheme,
  useMantineTheme,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router-dom';

import { Icons } from '@/components/icons';
import { TaskDetectionTab } from '@/components/task-details/task-detection-tab';
import { TaskRecipeModelTab } from '@/components/task-details/task-recipe-model-tab';
import { TaskRecipeRegionsTab } from '@/components/task-details/task-recipe-regions-tab';
import { ConfirmationDialog } from '@/components/ui/confirmation-dialog';
import { useOptimisticTaskUpdate } from '@/hooks/use-optimistic-task-update';
import { useTaskStatusPolling } from '@/hooks/use-task-status-polling';
import { formatDateTime, formatRelativeTime } from '@/lib/display-utils';
import {
  useDeleteTask,
  useDownloadTaskResults,
  useStartTask,
  useStopTask,
  useTask,
  useTaskRecipe,
} from '@/lib/queries/task';
import { Can } from '@/lib/rbac';
import { useTaskStore } from '@/lib/store/task-store';
import { getTaskTypeColor } from '@/lib/utils';

export function TaskDetailsPage() {
  const { t, i18n } = useTranslation(['tasks', 'common']);
  const { taskId } = useParams<{ taskId: string }>();
  const navigate = useNavigate();
  const theme = useMantineTheme();
  const computedColorScheme = useComputedColorScheme();
  const isDark = computedColorScheme === 'dark';
  const { selectTask } = useTaskStore();
  const queryClient = useQueryClient();
  const { data: task, isLoading, error, refetch } = useTask(taskId || '');
  const {
    data: taskRecipe,
    isLoading: recipeLoading,
    error: recipeError,
  } = useTaskRecipe(taskId || '');

  const { mutate: stopTask, isPending: isStoppingTask } = useStopTask();
  const { mutate: deleteTask, isPending: isDeletingTask } = useDeleteTask();
  const { mutate: startTask, isPending: isStartingTask } = useStartTask();
  const { mutate: downloadResults, isPending: isDownloading } = useDownloadTaskResults();
  const { startTaskOptimistically, stopTaskOptimistically } = useOptimisticTaskUpdate();
  const [showStopModal, setShowStopModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showRestartModal, setShowRestartModal] = useState(false);
  const [activeTab, setActiveTab] = useState('task-info');

  useTaskStatusPolling({
    enabled: !!task && ['pending', 'running'].includes(task.status),
    onStatusChange: (newStatus, prevStatus) => {
      // Show notification when task completes
      if (prevStatus === 'running' && newStatus === 'completed') {
        notifications.show({
          color: 'green',
          message: t('tasks:notifications.taskCompletedMessage', { name: task?.name }),
          title: t('tasks:notifications.taskCompleted'),
        });
      } else if (prevStatus === 'running' && newStatus === 'failed') {
        notifications.show({
          color: 'red',
          message: t('tasks:notifications.taskFailedMessage', { name: task?.name }),
          title: t('tasks:notifications.taskFailed'),
        });
      }
    },
    onTaskFailure: (failedTaskId, error) => {
      // Additional error handling for task failures
      console.error(`Task ${failedTaskId} failed:`, error);
      // Refetch task details to ensure UI is up to date
      refetch();
      // Invalidate related queries
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['taskStats'] });
    },
    pollingInterval: 3000,
    taskId: taskId || '', // Poll every 3 seconds for pending tasks only
  });

  useEffect(() => {
    if (task) {
      selectTask(String(task.id));
    }

    return () => {
      selectTask(null);
    };
  }, [task, selectTask]);

  const handleBack = () => {
    navigate('/tasks');
  };

  const handleStartTask = () => {
    if (!task) return;

    // Apply optimistic update immediately
    startTaskOptimistically(String(task.id));

    startTask(String(task.id), {
      onError: (error) => {
        // Revert on error by refetching
        refetch();
        notifications.show({
          color: 'red',
          message: error instanceof Error ? error.message : t('common:errorOccurred'),
          title: t('tasks:notifications.taskStartError'),
        });
      },
      onSuccess: () => {
        notifications.show({
          color: 'green',
          message: t('tasks:notifications.taskStartedMessage', {
            name: task.name,
          }),
          title: t('tasks:notifications.taskStarted'),
        });
        refetch();
      },
    });
  };

  const handleRestartTask = () => {
    if (!task) return;

    // Show confirmation dialog if task is completed
    if (task.status === 'completed') {
      setShowRestartModal(true);
    } else {
      confirmRestartTask();
    }
  };

  const confirmRestartTask = () => {
    if (!task) return;

    // Apply optimistic update immediately
    startTaskOptimistically(String(task.id));
    setShowRestartModal(false);

    // Restart is the same as start for a stopped/completed/failed task
    startTask(String(task.id), {
      onError: (error) => {
        // Revert on error by refetching
        refetch();
        notifications.show({
          color: 'red',
          message: error instanceof Error ? error.message : t('common:errorOccurred'),
          title: t('tasks:details.restartFailed'),
        });
      },
      onSuccess: () => {
        notifications.show({
          color: 'blue',
          message: t('tasks:details.taskRestartedMessage', { name: task.name }),
          title: t('tasks:details.taskRestarted'),
        });
        refetch();
      },
    });
  };

  const handleStopTask = () => {
    if (!task) return;
    setShowStopModal(true);
  };

  const confirmStopTask = () => {
    if (!task) return;

    // Apply optimistic update immediately
    stopTaskOptimistically(String(task.id));
    setShowStopModal(false);

    stopTask(String(task.id), {
      onError: (error) => {
        // Revert on error by refetching
        refetch();
        // Show error notification to replace the success one
        notifications.show({
          color: 'red',
          message: error instanceof Error ? error.message : t('common:errorOccurred'),
          title: t('tasks:notifications.taskStopError'),
        });
      },
      onSuccess: () => {
        notifications.show({
          color: 'yellow',
          message: t('tasks:notifications.taskStoppedMessage', {
            name: task.name,
          }),
          title: t('tasks:notifications.taskStopped'),
        });
      },
    });
  };

  const handleDeleteTask = () => {
    if (!task) return;
    setShowDeleteModal(true);
  };

  const confirmDeleteTask = () => {
    if (!task) return;

    deleteTask(String(task.id), {
      onError: (error) => {
        notifications.show({
          color: 'red',
          message: error instanceof Error ? error.message : t('common:errorOccurred'),
          title: t('tasks:notifications.taskDeleteError'),
        });
      },
      onSuccess: () => {
        notifications.show({
          color: 'green',
          message: t('tasks:notifications.taskDeletedMessage', {
            name: task.name,
          }),
          title: t('tasks:notifications.taskDeleted'),
        });
        navigate('/tasks');
      },
    });
    setShowDeleteModal(false);
  };

  // Show loading state when either task or recipe is loading
  if (isLoading || recipeLoading) {
    return (
      <div style={{ padding: '2rem' }}>
        <Center style={{ height: 300 }}>
          <Loader size="md" />
        </Center>
      </div>
    );
  }

  if (error || !task) {
    return (
      <div style={{ padding: '2rem' }}>
        <Center style={{ flexDirection: 'column', height: 300 }}>
          <Text c="red" mb="md">
            {error instanceof Error ? error.message : t('tasks:taskNotFound')}
          </Text>
          <Button
            variant="outline"
            leftSection={<Icons.ArrowLeft size={16} />}
            onClick={handleBack}
          >
            {t('tasks:backToTasks')}
          </Button>
        </Center>
      </div>
    );
  }

  return (
    <div
      style={{
        margin: '0 auto',
        maxWidth: '1200px',
        minHeight: '100vh',
        padding: '1rem',
      }}
    >
      {/* Page Header */}
      <Paper
        p="lg"
        radius="md"
        withBorder
        mb="lg"
        style={{
          backgroundColor: isDark ? theme.colors.dark?.[8] || theme.colors.gray[9] : theme.white,
          borderColor: isDark
            ? theme.colors.dark?.[5] || theme.colors.gray[6]
            : theme.colors.gray[2],
        }}
      >
        <Stack gap="md">
          {/* First Row: Navigation, Title, Description, and Actions */}
          <Group justify="space-between" align="flex-start">
            <Group gap="md" align="flex-start">
              <ActionIcon variant="subtle" color="gray" size="xl" onClick={handleBack}>
                <Icons.ArrowLeft size={24} />
              </ActionIcon>
              <div>
                <Title order={1} size="h2">
                  {task.name}
                </Title>
                {task.description && (
                  <Text size="sm" c="dimmed" mt="xs" style={{ maxWidth: '600px' }}>
                    {task.description}
                  </Text>
                )}
              </div>
            </Group>

            <Group gap="sm">
              {/* Download Results button - only enabled when task is completed */}
              <Can
                perform="update"
                on="tasks"
                yes={
                  <Button
                    leftSection={<Icons.Download size={16} />}
                    variant="light"
                    onClick={() =>
                      downloadResults({ taskId: String(task.id), taskName: task.name })
                    }
                    loading={isDownloading}
                    disabled={isDownloading || task.status !== 'completed'}
                  >
                    {t('tasks:action.downloadResults')}
                  </Button>
                }
              />

              {/* Edit button - disabled while running */}
              <Can
                perform="update"
                on="tasks"
                yes={
                  <Button
                    leftSection={<Icons.Edit size={16} />}
                    variant="light"
                    onClick={() => navigate(`/tasks/${taskId}/edit`, { replace: true })}
                    disabled={task.status === 'running'}
                  >
                    {t('tasks:action.edit')}
                  </Button>
                }
              />

              {/* Delete button - disabled while running */}
              <Can
                perform="delete"
                on="tasks"
                yes={
                  <ActionIcon
                    variant="light"
                    color="red"
                    size="lg"
                    onClick={handleDeleteTask}
                    loading={isDeletingTask}
                    disabled={isDeletingTask || task.status === 'running'}
                  >
                    <Icons.Trash size={18} />
                  </ActionIcon>
                }
              />
            </Group>
          </Group>

          {/* Second Row: Metadata */}
          <Group gap="md" wrap="nowrap" style={{ overflowX: 'auto' }}>
            {taskRecipe?.taskType && (
              <Group gap="xs">
                <Icons.Tag size={16} style={{ opacity: 0.6 }} />
                <Text size="sm" c="dimmed">
                  {t('recipes:labels.taskType')}:
                </Text>
                <Badge color={getTaskTypeColor(taskRecipe.taskType)} variant="light">
                  {t(`recipes:taskTypes.${taskRecipe.taskType}`)}
                </Badge>
              </Group>
            )}

            <Group gap="xs">
              <Icons.Calendar size={16} style={{ opacity: 0.6 }} />
              <Text size="sm" c="dimmed">
                {t('recipes:labels.created')}:
              </Text>
              <Tooltip
                label={formatDateTime(
                  task.createdAt || task.created_time || new Date().toISOString(),
                  i18n.language === 'zh-TW' ? 'zh-TW' : 'en-US'
                )}
              >
                <Text size="sm" fw={500}>
                  {formatRelativeTime(
                    task.createdAt || task.created_time || new Date().toISOString(),
                    i18n.language === 'zh-TW' ? 'zh-TW' : 'en-US'
                  )}
                </Text>
              </Tooltip>
            </Group>

            <Group gap="xs">
              <Icons.Clock size={16} style={{ opacity: 0.6 }} />
              <Text size="sm" c="dimmed">
                {t('recipes:labels.lastModified')}:
              </Text>
              {task.updated_time ? (
                <Tooltip
                  label={formatDateTime(
                    task.updated_time,
                    i18n.language === 'zh-TW' ? 'zh-TW' : 'en-US'
                  )}
                >
                  <Text size="sm" fw={500}>
                    {formatRelativeTime(
                      task.updated_time,
                      i18n.language === 'zh-TW' ? 'zh-TW' : 'en-US'
                    )}
                  </Text>
                </Tooltip>
              ) : (
                <Text size="sm" fw={500}>
                  N/A
                </Text>
              )}
            </Group>

            {task.created_user && (
              <Group gap="xs">
                <Icons.User size={16} style={{ opacity: 0.6 }} />
                <Text size="sm" c="dimmed">
                  {t('tasks:table.creator')}:
                </Text>
                <Text size="sm" fw={500}>
                  {task.created_user.username}
                </Text>
              </Group>
            )}

            {task.localPath && (
              <Group gap="xs">
                <Icons.File size={16} style={{ opacity: 0.6 }} />
                <Text size="sm" c="dimmed">
                  {t('tasks:table.filePath')}:
                </Text>
                <Text size="sm" fw={500} style={{ wordBreak: 'break-all' }}>
                  {task.localPath}
                </Text>
              </Group>
            )}
          </Group>
        </Stack>
      </Paper>

      {/* Tabs for different sections */}
      <Tabs value={activeTab} onChange={(value) => setActiveTab(value || 'task-info')}>
        <Tabs.List>
          <Tabs.Tab value="task-info" leftSection={<Icons.Play size={16} />}>
            {t('tasks:tabs.taskInfo')}
          </Tabs.Tab>
          <Tabs.Tab value="regions" leftSection={<Icons.Map size={16} />}>
            {t('recipes:tabs.regions')}
          </Tabs.Tab>
          <Tabs.Tab value="model" leftSection={<Icons.Brain size={16} />}>
            {t('recipes:tabs.modelConfig')}
          </Tabs.Tab>
        </Tabs.List>

        <Tabs.Panel value="task-info" pt="xl">
          <TaskDetectionTab
            task={task}
            taskType={!recipeLoading ? taskRecipe?.taskType : undefined}
            isRecipeLoading={recipeLoading}
            onStart={handleStartTask}
            onStop={handleStopTask}
            onRestart={handleRestartTask}
            isStarting={isStartingTask}
            isStopping={isStoppingTask}
            isRestarting={isStartingTask}
            getStatusColor={() => {
              const displayStatus =
                isStoppingTask && task.status === 'stopped' ? 'stopping' : task.status;
              switch (displayStatus) {
                case 'not_started':
                  return 'gray';
                case 'running':
                  return 'blue';
                case 'completed':
                  return 'green';
                case 'failed':
                  return 'red';
                case 'stopping':
                case 'stopped':
                  return 'orange';
                case 'pending':
                  return 'yellow';
                default:
                  return 'gray';
              }
            }}
          />
        </Tabs.Panel>

        <Tabs.Panel value="regions" pt="xl">
          {recipeLoading ? (
            <Center h={400}>
              <Loader size="md" />
            </Center>
          ) : recipeError ? (
            <Center h={400}>
              <Stack align="center" gap="sm">
                <Icons.AlertCircle size={48} style={{ opacity: 0.3 }} />
                <Text size="sm" c="red" ta="center">
                  {t('recipes:error.failedToLoadRecipe')}
                </Text>
              </Stack>
            </Center>
          ) : taskRecipe ? (
            <TaskRecipeRegionsTab recipe={taskRecipe} />
          ) : (
            <Center h={400}>
              <Stack align="center" gap="sm">
                <Icons.Map size={48} style={{ opacity: 0.3 }} />
                <Text size="sm" c="dimmed" ta="center">
                  {t('recipes:noRecipeData')}
                </Text>
              </Stack>
            </Center>
          )}
        </Tabs.Panel>

        <Tabs.Panel value="model" pt="xl">
          {recipeLoading ? (
            <Center h={400}>
              <Loader size="md" />
            </Center>
          ) : recipeError ? (
            <Center h={400}>
              <Stack align="center" gap="sm">
                <Icons.AlertCircle size={48} style={{ opacity: 0.3 }} />
                <Text size="sm" c="red" ta="center">
                  {t('recipes:error.failedToLoadRecipe')}
                </Text>
              </Stack>
            </Center>
          ) : taskRecipe ? (
            <TaskRecipeModelTab recipe={taskRecipe} />
          ) : (
            <Center h={400}>
              <Stack align="center" gap="sm">
                <Icons.Brain size={48} style={{ opacity: 0.3 }} />
                <Text size="sm" c="dimmed" ta="center">
                  {t('recipes:noRecipeData')}
                </Text>
              </Stack>
            </Center>
          )}
        </Tabs.Panel>
      </Tabs>

      {/* Stop Task Confirmation Dialog */}
      <ConfirmationDialog
        opened={showStopModal}
        onClose={() => setShowStopModal(false)}
        onConfirm={confirmStopTask}
        title={t('tasks:modals.stopTask.title')}
        message={t('tasks:modals.stopTask.message', { name: task.name })}
        confirmText={t('tasks:modals.stopTask.confirm')}
        cancelText={t('common:cancel')}
        confirmColor="orange"
        loading={isStoppingTask}
      />

      {/* Delete Task Confirmation Dialog */}
      <ConfirmationDialog
        opened={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        onConfirm={confirmDeleteTask}
        title={t('tasks:modals.deleteTask.title')}
        message={t('tasks:modals.deleteTask.message', { name: task.name })}
        confirmText={t('tasks:modals.deleteTask.confirm')}
        cancelText={t('common:cancel')}
        confirmColor="red"
        loading={isDeletingTask}
      />

      {/* Restart Task Confirmation Dialog */}
      <ConfirmationDialog
        opened={showRestartModal}
        onClose={() => setShowRestartModal(false)}
        onConfirm={confirmRestartTask}
        title={t('tasks:modals.restartTask.title')}
        message={t('tasks:modals.restartTask.message', { name: task.name })}
        confirmText={t('tasks:modals.restartTask.confirm')}
        cancelText={t('common:cancel')}
        confirmColor="blue"
        loading={isStartingTask}
      />
    </div>
  );
}
