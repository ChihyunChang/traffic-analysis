import { ActionIcon, Badge, Box, Button, Menu, Progress,Stack, Text } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

import { Icons } from "@/components/icons";
import { PageLayout } from "@/components/page-layout/page-layout";
import { ConfirmationDialog,DataTable, type DataTableColumn } from "@/components/ui";
import { usePageTableHeight } from "@/lib/hooks";
import { useDeleteTask,useTasks } from "@/lib/queries/task";
import { Can, useRBAC } from "@/lib/rbac";
import { getTaskTypeColor, highlightSearchTerm } from "@/lib/utils";
import type { Task } from "@/types/task";

export function TasksPage() {
  const { t } = useTranslation(["tasks", "common"]);
  const navigate = useNavigate();
  const { tableHeight } = usePageTableHeight();
  const { data: tasks = [], isLoading } = useTasks();
  const deleteTaskMutation = useDeleteTask();
  const { permissions } = useRBAC();
  const [taskToDelete, setTaskToDelete] = useState<Task | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  const handleCreateTask = useCallback(() => {
    navigate("/tasks/create");
  }, [navigate]);

  const handleViewDetails = (task: Task) => {
    navigate(`/tasks/${task.id}`);
  };

  const handleEditTask = (task: Task) => {
    navigate(`/tasks/${task.id}/edit`);
  };

  const handleDeleteTask = (task: Task) => {
    setTaskToDelete(task);
    setShowDeleteModal(true);
  };

  const confirmDeleteTask = async () => {
    if (!taskToDelete) return;

    try {
      await deleteTaskMutation.mutateAsync(String(taskToDelete.id));
      notifications.show({
        color: "green",
        message: t("tasks:notifications.deleteSuccessMessage"),
        title: t("tasks:notifications.deleteSuccess"),
      });
      setShowDeleteModal(false);
      setTaskToDelete(null);
    } catch {
      notifications.show({
        color: "red",
        message: t("tasks:notifications.deleteError"),
        title: t("common:error"),
      });
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed":
        return "green";
      case "running":
        return "blue";
      case "pending":
        return "yellow";
      case "not_started":
        return "gray";
      case "failed":
        return "red";
      case "stopped":
        return "orange";
      default:
        return "gray";
    }
  };


  const columns: DataTableColumn<Task>[] = [
    {
      key: "name",
      label: t("tasks:table.name"),
      render: (task: Task, globalFilter?: string) => (
        <Box>
          <Text fw={500} size="sm">
            {globalFilter ? highlightSearchTerm(task.name, globalFilter) : task.name}
          </Text>
          <Text size="xs" c="dimmed" lineClamp={1}>
            {globalFilter && task.description ? highlightSearchTerm(task.description, globalFilter) : (task.description || t("tasks:noDescription"))}
          </Text>
        </Box>
      ),
    },
    {
      key: "status",
      label: t("tasks:table.status"),
      render: (task: Task) => (
        <Badge color={getStatusColor(task.status)} variant="light" size="md">
          {t(`tasks:status.${task.status}`)}
        </Badge>
      ),
    },
    {
      key: "progress",
      label: t("tasks:table.progress"),
      render: (task: Task) => (
        <Box style={{ width: "100%" }}>
          <Progress
            value={task.progress || 0}
            color={getStatusColor(task.status)}
            size="sm"
            radius="sm"
            animated={task.status === "running"}
            striped={task.status === "running"}
          />
          <Text size="xs" ta="right" c="dimmed" mt={4}>
            {task.progress || 0}%
          </Text>
        </Box>
      ),
    },
    {
      key: "resultType",
      label: t("tasks:table.type"),
      render: (task: Task) => (
        <Badge color={getTaskTypeColor(task.resultType || 'traffic_statistics')} variant="light" size="md">
          {t(`tasks:taskType.${task.resultType || 'traffic_statistics'}`)}
        </Badge>
      ),
    },
    {
      key: "recipeName",
      label: t("tasks:table.recipe"),
      render: (task: Task) => (
        <Text size="sm" lineClamp={1}>
          {task.recipeName || "—"}
        </Text>
      ),
    },
    {
      key: "createdAt",
      label: t("tasks:table.createdAt"),
      render: (task: Task) => {
        if (!task.createdAt) return <Text size="sm">—</Text>;
        const date = new Date(task.createdAt);
        return <Text size="sm">{date.toLocaleDateString()}</Text>;
      },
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
          <Menu.Item
            leftSection={<Icons.Eye size={16} />}
            onClick={() => handleViewDetails(task)}
          >
            {t("tasks:action.viewDetails")}
          </Menu.Item>
          
          <Can perform="update" on="tasks" yes={
            <Menu.Item
              leftSection={<Icons.Edit size={16} />}
              onClick={() => handleEditTask(task)}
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
                onClick={() => handleDeleteTask(task)}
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
    <PageLayout
      title={t("tasks:title")}
      description={t("tasks:description")}
      actions={
        <Can perform="create" on="tasks" yes={
          <Button 
            leftSection={<Icons.Plus size={16} />} 
            onClick={handleCreateTask}
            color="blue"
          >
            {t("tasks:creation.createTask")}
          </Button>
        } />
      }
    >
      <Stack gap="lg">
        <DataTable<Task>
          data={tasks || []}
          columns={columns}
          loading={isLoading}
          actions={actions}
          onRowClick={handleViewDetails}
          height={tableHeight}
          emptyMessage={t("tasks:noTasks")}
          defaultSort={{ direction: 'desc', key: 'createdAt' }}
          showPagination={true}
          pageSize={10}
          enableGlobalFilter={true}
        />
      </Stack>

      {/* Delete Confirmation Dialog */}
      <ConfirmationDialog
        opened={showDeleteModal}
        onClose={() => {
          setShowDeleteModal(false);
          setTaskToDelete(null);
        }}
        onConfirm={confirmDeleteTask}
        title={t('tasks:modals.deleteTask.title')}
        message={taskToDelete ? t('tasks:modals.deleteTask.message', { name: taskToDelete.name }) : ''}
        confirmText={t('tasks:modals.deleteTask.confirm')}
        cancelText={t('common:button.cancel')}
        confirmColor="red"
        loading={deleteTaskMutation.isPending}
      />
    </PageLayout>
  );
}