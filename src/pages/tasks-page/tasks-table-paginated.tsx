import { ActionIcon, Badge, Box, Menu, Progress, Text, Tooltip } from "@mantine/core";
import { useTranslation } from "react-i18next";

import { Icons } from "@/components/icons";
import type { ServerDataTableColumn } from "@/components/ui/server-paginated-data-table";
import { ServerPaginatedDataTable } from "@/components/ui/server-paginated-data-table";
import { formatRelativeTime, formatTableTimestamp } from "@/lib/display-utils";
import { Can, useRBAC } from "@/lib/rbac";
import { getTaskTypeColor, highlightSearchTerm } from "@/lib/utils";
import type { PaginatedResponse } from "@/types/pagination";
import type { Task } from "@/types/task";

interface TasksTablePaginatedProps {
  data: PaginatedResponse<Task>;
  isLoading: boolean;
  onDelete?: (task: Task) => void;
  onEdit?: (task: Task) => void;
  onView?: (task: Task) => void;
  height?: number;
  currentPage: number;
  pageSize: number;
  searchTerm: string;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  onSearchChange: (term: string) => void;
  onSearchClear: () => void;
}

export function TasksTablePaginated({
  data,
  isLoading,
  onDelete,
  onEdit,
  onView,
  height = 700,
  currentPage,
  pageSize,
  searchTerm,
  onPageChange,
  onPageSizeChange,
  onSearchChange,
  onSearchClear,
}: TasksTablePaginatedProps) {
  const { t, i18n } = useTranslation(["tasks", "common"]);
  const { permissions } = useRBAC();

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed":
        return "green";
      case "running":
        return "blue";
      case "queued":
        return "yellow";
      case "failed":
        return "red";
      case "cancelled":
        return "gray";
      case "stopped":
        return "orange";
      default:
        return "gray";
    }
  };

  const columns: ServerDataTableColumn<Task>[] = [
    {
      key: "name",
      label: t("tasks:table.name"),
      render: (task: Task, globalFilter?: string) => (
        <Box>
          <Text fw={500} size="sm">
            {globalFilter ? highlightSearchTerm(task.name, globalFilter) : task.name}
          </Text>
          <Text size="xs" c="dimmed" lineClamp={1}>
            {globalFilter && task.description 
              ? highlightSearchTerm(task.description, globalFilter) 
              : (task.description || t("tasks:noDescription"))}
          </Text>
        </Box>
      ),
      sortable: true,
    },
    {
      key: "status",
      label: t("tasks:table.status"),
      render: (task: Task) => (
        <Badge color={getStatusColor(task.status)} variant="light" size="md">
          {t(`tasks:status.${task.status}`)}
        </Badge>
      ),
      width: 120,
    },
    {
      key: "progress",
      label: t("tasks:table.progress"),
      render: (task: Task) => (
        <Box style={{ width: "100%" }}>
          <Progress
            value={task.progress}
            color={getStatusColor(task.status)}
            size="sm"
            radius="sm"
            animated={task.status === "running"}
            striped={task.status === "running"}
          />
          <Text size="xs" ta="right" c="dimmed" mt={4}>
            {task.progress}%
          </Text>
        </Box>
      ),
      width: 120,
    },
    {
      key: "resultType",
      label: t("tasks:table.type"),
      render: (task: Task) => (
        <Badge color={getTaskTypeColor(task.resultType)} variant="light" size="md">
          {t(`tasks:taskType.${task.resultType}`)}
        </Badge>
      ),
      width: 150,
    },
    {
      key: "recipeName",
      label: t("tasks:table.recipe"),
      render: (task: Task) => (
        <Text size="sm" lineClamp={1}>
          {task.recipeName || "—"}
        </Text>
      ),
      width: 200,
    },
    {
      key: "createdAt",
      label: t("tasks:table.createdAt"),
      render: (task: Task) => {
        if (!task.createdAt) return <Text size="sm">—</Text>;
        return (
          <Tooltip label={formatTableTimestamp(task.createdAt)}>
            <Text size="sm">{formatRelativeTime(task.createdAt, i18n.language)}</Text>
          </Tooltip>
        );
      },
      sortable: true,
      width: 150,
    },
  ];

  const actions = (task: Task): React.ReactNode => {
    const hasAnyAction = permissions.tasks.view || permissions.tasks.update || permissions.tasks.delete;
    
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
          <Can perform="view" on="tasks" yes={
            <Menu.Item
              leftSection={<Icons.Eye size={16} />}
              onClick={() => onView?.(task)}
            >
              {t("tasks:action.viewDetails")}
            </Menu.Item>
          } />
          
          <Can perform="update" on="tasks" yes={
            <Menu.Item
              leftSection={<Icons.Edit size={16} />}
              onClick={() => onEdit?.(task)}
            >
              {t("common:action.edit")}
            </Menu.Item>
          } />
          
          <Can perform="delete" on="tasks" yes={
            <>
              <Menu.Divider />
              <Menu.Item
                leftSection={<Icons.Trash size={16} />}
                color="red"
                onClick={() => onDelete?.(task)}
                disabled={task.status === "running"}
              >
                {t("common:action.delete")}
              </Menu.Item>
            </>
          } />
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
      emptyMessage={t("tasks:noTasks")}
      currentPage={currentPage}
      pageSize={pageSize}
      searchTerm={searchTerm}
      onPageChange={onPageChange}
      onPageSizeChange={onPageSizeChange}
      onSearchChange={onSearchChange}
      onSearchClear={onSearchClear}
      onRowClick={onView}
    />
  );
}