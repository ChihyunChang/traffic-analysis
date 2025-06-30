import { Badge, Button, Group, Tooltip } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';

import { Icons } from '@/components/icons';
import { PageLayout } from '@/components/page-layout/page-layout';
import { ConfirmationDialog } from '@/components/ui';
import { usePagination } from '@/hooks/use-pagination';
import { useTaskListPolling } from '@/hooks/use-task-list-polling';
import { usePageTableHeight } from '@/lib/hooks';
import { useDeleteTask, useDownloadTaskResults, useTasksPaginated } from '@/lib/queries/task';
import { Can } from '@/lib/rbac';
import type { Task } from '@/types/task';

import { TasksTablePaginated } from './tasks-table-paginated';

export function TasksPagePaginated() {
  const { t } = useTranslation(['tasks', 'common']);
  const navigate = useNavigate();
  const { tableHeight } = usePageTableHeight();

  // Use pagination hook with task-specific search fields
  const {
    page,
    pageSize,
    debouncedSearchTerm,
    ordering,
    onPageChange,
    onPageSizeChange,
    onSearchChange,
    onSearchClear,
    onSortingChange,
    onFilterChange,
    getFilterValue,
    queryParams,
  } = usePagination(10, ['name']); // Tasks use 'name' field for search

  // Use paginated tasks query
  const { data: tasksData, isLoading, refetch } = useTasksPaginated(queryParams);
  const deleteTaskMutation = useDeleteTask();
  const { mutate: downloadResults } = useDownloadTaskResults();

  const [taskToDelete, setTaskToDelete] = useState<Task | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  // Use polling hook for active tasks
  const { isPolling } = useTaskListPolling({
    enabled: !isLoading && !!tasksData?.results,
    params: queryParams,
    pollingInterval: 3000,
    tasks: tasksData?.results || [],
  });

  // Check if we have any active tasks
  const hasActiveTasks =
    tasksData?.results?.some((task) => ['pending', 'running'].includes(task.status)) || false;

  // Count active tasks
  const activeTaskCount =
    tasksData?.results?.filter((task) => ['pending', 'running'].includes(task.status)).length || 0;

  // Default empty data if loading
  const paginatedData = tasksData || {
    count: 0,
    next: null,
    previous: null,
    results: [],
  };

  const handleCreateTask = useCallback(() => {
    navigate('/tasks/create');
  }, [navigate]);

  const handleViewDetails = useCallback(
    (task: Task) => {
      navigate(`/tasks/${task.id}`);
    },
    [navigate]
  );

  const handleEditTask = useCallback(
    (task: Task) => {
      navigate(`/tasks/${task.id}/edit`);
    },
    [navigate]
  );

  const handleDeleteTask = useCallback((task: Task) => {
    setTaskToDelete(task);
    setShowDeleteModal(true);
  }, []);

  const handleDownloadTask = useCallback(
    (task: Task) => {
      downloadResults({ taskId: String(task.id), taskName: task.name });
    },
    [downloadResults]
  );

  const confirmDeleteTask = async () => {
    if (!taskToDelete) return;

    try {
      await deleteTaskMutation.mutateAsync(String(taskToDelete.id));
      notifications.show({
        color: 'green',
        message: t('tasks:notifications.taskDeletedMessage', { name: taskToDelete.name }),
        title: t('tasks:notifications.taskDeleted'),
      });
      setShowDeleteModal(false);
      setTaskToDelete(null);
      refetch(); // Refresh data after deletion
    } catch {
      notifications.show({
        color: 'red',
        message: t('tasks:notifications.taskDeleteError'),
        title: t('common:error'),
      });
    }
  };

  return (
    <PageLayout
      title={t('tasks:title')}
      description={t('tasks:description')}
      actions={
        <Group gap="md">
          {hasActiveTasks && (
            <Tooltip
              label={
                isPolling ? t('tasks:polling.refreshInterval') : t('tasks:polling.autoRefresh')
              }
              position="bottom"
            >
              <Badge
                variant="light"
                color={isPolling ? 'blue' : 'gray'}
                size="lg"
                leftSection={
                  <Icons.Refresh
                    size={14}
                    style={
                      isPolling
                        ? {
                            animation: 'spin 2s linear infinite',
                          }
                        : undefined
                    }
                  />
                }
              >
                {t('tasks:polling.activeTasks', { count: activeTaskCount })}
              </Badge>
            </Tooltip>
          )}
          <Can
            perform="create"
            on="tasks"
            yes={
              <Button
                leftSection={<Icons.Plus size={16} />}
                onClick={handleCreateTask}
                color="blue"
              >
                {t('tasks:creation.createTask')}
              </Button>
            }
          />
        </Group>
      }
    >
      {/* Tasks Table with Server-side Pagination */}
      <TasksTablePaginated
        data={paginatedData}
        isLoading={isLoading}
        onDelete={handleDeleteTask}
        onEdit={handleEditTask}
        onView={handleViewDetails}
        onDownload={handleDownloadTask}
        height={tableHeight}
        currentPage={page}
        pageSize={pageSize}
        searchTerm={debouncedSearchTerm}
        ordering={ordering}
        onPageChange={onPageChange}
        onPageSizeChange={onPageSizeChange}
        onSearchChange={onSearchChange}
        onSearchClear={onSearchClear}
        onSortingChange={onSortingChange}
        onFilterChange={onFilterChange}
        getFilterValue={getFilterValue}
      />

      {/* Delete Confirmation Dialog */}
      <ConfirmationDialog
        opened={showDeleteModal}
        onClose={() => {
          setShowDeleteModal(false);
          setTaskToDelete(null);
        }}
        onConfirm={confirmDeleteTask}
        title={t('tasks:modals.deleteTask.title')}
        message={
          taskToDelete ? t('tasks:modals.deleteTask.message', { name: taskToDelete.name }) : ''
        }
        confirmText={t('tasks:modals.deleteTask.confirm')}
        cancelText={t('common:button.cancel')}
        confirmColor="red"
        loading={deleteTaskMutation.isPending}
      />

      {/* CSS for spin animation */}
      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </PageLayout>
  );
}
