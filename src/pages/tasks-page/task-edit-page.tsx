import { Alert,Center, Loader } from "@mantine/core";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate,useParams } from "react-router-dom";

import { Icons } from "@/components/icons";
import { PageLayout } from "@/components/page-layout/page-layout";
import { TaskCreationForm } from "@/components/task-creation/task-creation-form";
import { PageLoader } from "@/components/ui";
import { useTask } from "@/lib/queries/task";
import { useRBAC } from "@/lib/rbac";

export function TaskEditPage() {
  const { taskId } = useParams<{ taskId: string }>();
  const { t } = useTranslation(["tasks", "common"]);
  const navigate = useNavigate();
  const { permissions, user } = useRBAC();
  
  // Fetch task data for editing
  const { data: task, isLoading, error } = useTask(taskId || "");

  // Check permission
  useEffect(() => {
    if (user && !permissions.tasks.update) {
      navigate('/tasks');
    }
  }, [permissions, navigate, user]);

  // Show loader while checking permissions
  if (!user) {
    return <PageLoader />;
  }

  // Prevent access if no permission
  if (!permissions.tasks.update) {
    return null;
  }


  if (isLoading) {
    return (
      <PageLayout
        title={t("tasks:edit.title")}
        description={t("tasks:edit.loading")}
      >
        <Center h={400}>
          <Loader size="xl" variant="dots" />
        </Center>
      </PageLayout>
    );
  }

  if (error || !task) {
    return (
      <PageLayout
        title={t("tasks:edit.title")}
        description={t("tasks:edit.error")}
      >
        <Alert
          icon={<Icons.AlertCircle size={16} />}
          title={t("common:error")}
          color="red"
          variant="light"
        >
          {error?.message || t("tasks:taskNotFound")}
        </Alert>
      </PageLayout>
    );
  }

  return (
    <PageLayout
      title={t("tasks:edit.title")}
      description={t("tasks:edit.description", { name: task.name })}
    >
      <TaskCreationForm editTask={task} />
    </PageLayout>
  );
}