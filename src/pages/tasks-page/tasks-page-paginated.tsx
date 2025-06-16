import { Button } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

import { Icons } from "@/components/icons";
import { PageLayout } from "@/components/page-layout/page-layout";
import { ConfirmationDialog } from "@/components/ui";
import { usePagination } from "@/hooks/use-pagination";
import { usePageTableHeight } from "@/lib/hooks";
import { useDeleteTask, useTasksPaginated } from "@/lib/queries/task";
import { Can } from "@/lib/rbac";
import type { Task } from "@/types/task";

import { TasksTablePaginated } from "./tasks-table-paginated";

export function TasksPagePaginated() {
  const { t } = useTranslation(["tasks", "common"]);
  const navigate = useNavigate();
  const { tableHeight } = usePageTableHeight();
  
  // Use pagination hook
  const {
    page,
    pageSize,
    searchTerm,
    onPageChange,
    onPageSizeChange,
    onSearchChange,
    onSearchClear,
    queryParams,
  } = usePagination();

  // Use paginated tasks query
  const { data: tasksData, isLoading, refetch } = useTasksPaginated(queryParams);
  const deleteTaskMutation = useDeleteTask();
  
  const [taskToDelete, setTaskToDelete] = useState<Task | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  // Default empty data if loading
  const paginatedData = tasksData || {
    count: 0,
    next: null,
    previous: null,
    results: [],
  };

  const handleCreateTask = useCallback(() => {
    navigate("/tasks/create");
  }, [navigate]);

  const handleViewDetails = useCallback((task: Task) => {
    navigate(`/tasks/${task.id}`);
  }, [navigate]);

  const handleEditTask = useCallback((task: Task) => {
    navigate(`/tasks/${task.id}/edit`);
  }, [navigate]);

  const handleDeleteTask = useCallback((task: Task) => {
    setTaskToDelete(task);
    setShowDeleteModal(true);
  }, []);

  const confirmDeleteTask = async () => {
    if (!taskToDelete) return;

    try {
      await deleteTaskMutation.mutateAsync(taskToDelete.id);
      notifications.show({
        color: "green",
        message: t("tasks:notifications.deleteSuccessMessage"),
        title: t("tasks:notifications.deleteSuccess"),
      });
      setShowDeleteModal(false);
      setTaskToDelete(null);
      refetch(); // Refresh data after deletion
    } catch {
      notifications.show({
        color: "red",
        message: t("tasks:notifications.deleteError"),
        title: t("common:error"),
      });
    }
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
      {/* Tasks Table with Server-side Pagination */}
      <TasksTablePaginated
        data={paginatedData}
        isLoading={isLoading}
        onDelete={handleDeleteTask}
        onEdit={handleEditTask}
        onView={handleViewDetails}
        height={tableHeight}
        currentPage={page}
        pageSize={pageSize}
        searchTerm={searchTerm}
        onPageChange={onPageChange}
        onPageSizeChange={onPageSizeChange}
        onSearchChange={onSearchChange}
        onSearchClear={onSearchClear}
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
        message={taskToDelete ? t('tasks:modals.deleteTask.message', { name: taskToDelete.name }) : ''}
        confirmText={t('tasks:modals.deleteTask.confirm')}
        cancelText={t('common:button.cancel')}
        confirmColor="red"
        loading={deleteTaskMutation.isPending}
      />
    </PageLayout>
  );
}