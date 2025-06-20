import { ActionIcon, Badge, Box, Menu, Skeleton, Stack, Text, Tooltip } from '@mantine/core';
import { useTranslation } from 'react-i18next';

import { Icons } from '@/components/icons';
import { TaskProgressDisplay } from '@/components/task-dashboard/task-progress-display';
import { TaskFilters } from '@/components/ui/filters/task-filters';
import type { ServerDataTableColumn } from '@/components/ui/server-paginated-data-table';
import { ServerPaginatedDataTable } from '@/components/ui/server-paginated-data-table';
import { TASK_TYPE_TRANSLATION_KEYS } from '@/lib/constants/task-types';
import { formatRelativeTime, formatTableTimestamp } from '@/lib/display-utils';
import { useTaskRecipe } from '@/lib/queries/task';
import { Can, useRBAC } from '@/lib/rbac';
import { getTaskTypeColor, highlightSearchTerm } from '@/lib/utils';
import type { PaginatedResponse } from '@/types/pagination';
import type { Task } from '@/types/task';

interface TasksTablePaginatedProps {
  data: PaginatedResponse<Task>;
  isLoading: boolean;
  onDelete?: (task: Task) => void;
  onEdit?: (task: Task) => void;
  onView?: (task: Task) => void;
  onDownload?: (task: Task) => void;
  height?: number;
  currentPage: number;
  pageSize: number;
  searchTerm: string;
  ordering?: string;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  onSearchChange: (term: string) => void;
  onSearchClear: () => void;
  onSortingChange?: (field: string, direction?: 'asc' | 'desc') => void;
  onFilterChange?: (key: string, value: string | undefined) => void;
  getFilterValue?: (key: string) => string | undefined;
}

export function TasksTablePaginated({
  data,
  isLoading,
  onDelete,
  onEdit,
  onView,
  onDownload,
  height = 700,
  currentPage,
  pageSize,
  searchTerm,
  ordering,
  onPageChange,
  onPageSizeChange,
  onSearchChange,
  onSearchClear,
  onSortingChange,
  onFilterChange,
  getFilterValue,
}: TasksTablePaginatedProps) {
  const { t, i18n } = useTranslation(['tasks', 'common']);
  const { permissions } = useRBAC();

  // Component to fetch and display recipe name and type
  function RecipeCell({ taskId }: { taskId: string | number }) {
    const { data: recipe, isLoading } = useTaskRecipe(String(taskId));

    if (isLoading) {
      return (
        <Box>
          <Skeleton height={16} width="80%" mb={4} />
          <Skeleton height={12} width="60%" />
        </Box>
      );
    }

    if (!recipe) {
      return (
        <Text size="sm" c="dimmed">
          No recipe data
        </Text>
      );
    }

    // Get task type label
    const getTaskTypeLabel = (type: string) => {
      const translationKey =
        TASK_TYPE_TRANSLATION_KEYS[type as keyof typeof TASK_TYPE_TRANSLATION_KEYS];
      return translationKey ? t(translationKey) : type;
    };

    return (
      <Stack gap={4}>
        <Text size="sm" fw={500} lineClamp={1}>
          {recipe.name}
        </Text>
        {recipe.taskType && (
          <Badge color={getTaskTypeColor(recipe.taskType)} variant="light" size="xs">
            {getTaskTypeLabel(recipe.taskType)}
          </Badge>
        )}
      </Stack>
    );
  }

  // Function to calculate duration between start and finish time
  function calculateDuration(startTime?: string, finishedTime?: string): string {
    if (!startTime || !finishedTime) return '—';

    const start = new Date(startTime);
    const finish = new Date(finishedTime);
    const durationMs = finish.getTime() - start.getTime();

    if (durationMs < 0) return '—';

    const seconds = Math.floor(durationMs / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);

    if (hours > 0) {
      return `${hours}h ${minutes % 60}m`;
    } else if (minutes > 0) {
      return `${minutes}m ${seconds % 60}s`;
    } else {
      return `${seconds}s`;
    }
  }

  // Polling is handled by the parent component (tasks-page-paginated) to avoid conflicts

  const columns: ServerDataTableColumn<Task>[] = [
    {
      key: 'name',
      label: t('tasks:table.name'),
      render: (task: Task, globalFilter?: string) => {
        const taskName = task.name || 'Task';
        const taskId = task.id;

        if (globalFilter) {
          return (
            <Box>
              <Text fw={500} size="sm">
                {highlightSearchTerm(taskName, globalFilter)}
              </Text>
              {taskId && (
                <Text size="xs" c="dimmed" mt={2}>
                  ID: {highlightSearchTerm(taskId.toString(), globalFilter)}
                </Text>
              )}
            </Box>
          );
        }
        return (
          <Box>
            <Text fw={500} size="sm">
              {taskName}
            </Text>
            {taskId && (
              <Text size="xs" c="dimmed" mt={2}>
                ID: {taskId}
              </Text>
            )}
          </Box>
        );
      },
      sortable: true,
    },
    {
      key: 'status',
      label: t('tasks:table.status'),
      render: (task: Task) => <TaskProgressDisplay task={task} compact={false} showBadge={true} />,
      sortable: false,
      width: 160,
    },
    {
      key: 'recipes_id',
      label: t('tasks:table.recipe'),
      render: (task: Task) => <RecipeCell taskId={task.id || ''} />,
      sortable: false,
      width: 220,
    },
    {
      key: 'duration',
      label: t('tasks:table.duration'),
      render: (task: Task) => {
        const duration = calculateDuration(
          task.start_time || task.startedAt,
          task.finished_time || task.completedAt
        );
        return (
          <Text size="sm" c={duration === '—' ? 'dimmed' : undefined}>
            {duration}
          </Text>
        );
      },
      sortable: false,
      width: 100,
    },
    {
      key: 'created_user',
      label: t('tasks:table.creator'),
      render: (task: Task) => {
        const creator = task.created_user?.username || task.userName || 'Unknown';
        return (
          <Text size="sm" lineClamp={1}>
            {creator}
          </Text>
        );
      },
      sortable: false,
      width: 120,
    },
    {
      key: 'created_time',
      label: t('tasks:table.createdAt'),
      render: (task: Task) => {
        const createdTime = task.created_time || task.createdAt;
        if (!createdTime || typeof createdTime !== 'string')
          return (
            <Text size="sm" c="dimmed">
              —
            </Text>
          );
        return (
          <Tooltip label={formatTableTimestamp(createdTime, true, i18n.language)}>
            <Text size="sm">{formatRelativeTime(createdTime, i18n.language)}</Text>
          </Tooltip>
        );
      },
      sortable: true,
      width: 120,
    },
    {
      key: 'updated_time',
      label: t('tasks:table.updatedAt'),
      render: (task: Task) => {
        const updatedTime = task.updated_time || task.updatedAt;
        if (!updatedTime || typeof updatedTime !== 'string')
          return (
            <Text size="sm" c="dimmed">
              —
            </Text>
          );
        return (
          <Tooltip label={formatTableTimestamp(updatedTime, true, i18n.language)}>
            <Text size="sm">{formatRelativeTime(updatedTime, i18n.language)}</Text>
          </Tooltip>
        );
      },
      sortable: true,
      width: 120,
    },
  ];

  const actions = (task: Task): React.ReactNode => {
    const hasAnyAction =
      permissions.tasks.view || permissions.tasks.update || permissions.tasks.delete;

    if (!hasAnyAction) {
      return null;
    }

    return (
      <Menu position="bottom-end" withArrow withinPortal>
        <Menu.Target>
          <ActionIcon variant="subtle" color="gray">
            <Icons.Dots size={16} />
          </ActionIcon>
        </Menu.Target>
        <Menu.Dropdown>
          <Can
            perform="view"
            on="tasks"
            yes={
              <Menu.Item leftSection={<Icons.Eye size={16} />} onClick={() => onView?.(task)}>
                {t('tasks:action.viewDetails')}
              </Menu.Item>
            }
          />

          <Can
            perform="update"
            on="tasks"
            yes={
              <Menu.Item
                leftSection={<Icons.Download size={16} />}
                onClick={() => onDownload?.(task)}
                disabled={task.status !== 'completed'}
              >
                {t('tasks:action.downloadResults')}
              </Menu.Item>
            }
          />

          <Can
            perform="update"
            on="tasks"
            yes={
              <Menu.Item leftSection={<Icons.Edit size={16} />} onClick={() => onEdit?.(task)}>
                {t('common:action.edit')}
              </Menu.Item>
            }
          />

          <Can
            perform="delete"
            on="tasks"
            yes={
              <>
                <Menu.Divider />
                <Menu.Item
                  leftSection={<Icons.Trash size={16} />}
                  color="red"
                  onClick={() => onDelete?.(task)}
                  disabled={task.status === 'running'}
                >
                  {t('common:action.delete')}
                </Menu.Item>
              </>
            }
          />
        </Menu.Dropdown>
      </Menu>
    );
  };

  return (
    <ServerPaginatedDataTable
      data={data}
      columns={columns}
      loading={isLoading}
      actions={actions}
      height={height}
      stickyHeader
      emptyMessage={t('tasks:noTasks')}
      currentPage={currentPage}
      pageSize={pageSize}
      searchTerm={searchTerm}
      ordering={ordering}
      onPageChange={onPageChange}
      onPageSizeChange={onPageSizeChange}
      onSearchChange={onSearchChange}
      onSearchClear={onSearchClear}
      onSortingChange={onSortingChange}
      onRowClick={onView}
      filters={
        onFilterChange && getFilterValue ? (
          <TaskFilters
            status={getFilterValue('status')}
            onStatusChange={(value) => onFilterChange('status', value)}
            loading={isLoading}
          />
        ) : undefined
      }
    />
  );
}
