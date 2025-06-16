import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useLocation, useNavigate } from "react-router-dom";

import { PageLayout } from "@/components/page-layout/page-layout";
import { TaskCreationForm } from "@/components/task-creation/task-creation-form";
import { PageLoader } from "@/components/ui";
import { useRBAC } from "@/lib/rbac";

export function TaskCreationPage() {
  const { t } = useTranslation(["tasks", "common"]);
  const navigate = useNavigate();
  const location = useLocation();
  const { permissions, user } = useRBAC();
  
  // Get pre-selected recipe from navigation state
  const preSelectedRecipeId = location.state?.recipeId;

  // Check permission
  useEffect(() => {
    if (user && !permissions.tasks.create) {
      navigate('/tasks');
    }
  }, [permissions, navigate, user]);

  // Show loader while checking permissions
  if (!user) {
    return <PageLoader />;
  }

  // Prevent access if no permission
  if (!permissions.tasks.create) {
    return null;
  }

  return (
    <PageLayout
      title={t("tasks:createTask")}
      description={t("tasks:createTaskDescription")}
    >
      <TaskCreationForm preSelectedRecipeId={preSelectedRecipeId} />
    </PageLayout>
  );
}