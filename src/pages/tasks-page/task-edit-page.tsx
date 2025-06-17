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
import type { Task as ValidatorTask } from "@/lib/validator/task";
import type { Task as UITask } from "@/types/task";

// Map UITask to ValidatorTask format
function mapUITaskToValidatorTask(uiTask: UITask): ValidatorTask {
  return {
    completedAt: uiTask.completedAt || undefined,
    createdAt: uiTask.createdAt || uiTask.created_time || new Date().toISOString(),
    description: uiTask.description || '',
    duration: uiTask.duration || 0,
    endTime: uiTask.endTime || uiTask.finished_time || undefined,
    error: uiTask.error || undefined,
    id: String(uiTask.id),
    localPath: uiTask.localPath || uiTask.folder || '',
    metrics: uiTask.metrics || undefined,
    name: uiTask.name,
    priority: uiTask.priority || 'medium',
    progress: uiTask.progress || 0,
    recipeId: String(uiTask.recipeId || uiTask.recipes_id || 0),
    recipeName: uiTask.recipeName || '',
    resultType: uiTask.resultType || uiTask.taskType || 'traffic_statistics',
    resultsCount: uiTask.resultsCount || 0,
    startTime: uiTask.startTime || uiTask.start_time || undefined,
    startedAt: uiTask.startedAt || uiTask.start_time || undefined,
    status: uiTask.status,
    taskType: uiTask.taskType || uiTask.resultType || 'traffic_statistics',
    thumbnail: uiTask.thumbnail || undefined,
    userId: uiTask.userId || uiTask.created_user_id || '',
    userName: uiTask.userName || uiTask.created_user?.username || '',
    videoId: uiTask.videoId || undefined,
    videoName: uiTask.videoName || '',
    videoStreamUrl: 'videoStreamUrl' in uiTask && typeof uiTask.videoStreamUrl === 'string' ? uiTask.videoStreamUrl : undefined,
    videoUrl: uiTask.videoUrl || uiTask.folder || '',
  };
}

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
      <TaskCreationForm editTask={mapUITaskToValidatorTask(task)} />
    </PageLayout>
  );
}