import * as React from "react";
import { useNavigate, useParams } from "react-router-dom";

import { RecipeEditStepper } from "@/components/recipe-creation/edit-stepper";
import { RecipeNavigationGuard } from "@/components/recipe-creation/navigation-guard";
import { PageLoader } from "@/components/ui";
import { useRBAC } from "@/lib/rbac";

function RecipeEditPageInner() {
  const params = useParams<{ recipeId: string }>();
  const navigate = useNavigate();
  const rbacContext = useRBAC();
  
  const recipeId = params?.recipeId;
  const permissions = rbacContext?.permissions;
  const user = rbacContext?.user;

  // Check permission
  React.useEffect(() => {
    if (user && permissions && !permissions.recipes.update) {
      navigate('/recipes');
    }
  }, [permissions, navigate, user]);

  if (!recipeId) {
    return null;
  }

  // Show loader while checking permissions
  if (!user) {
    return <PageLoader />;
  }

  // Prevent access if no permission
  if (!permissions || !permissions.recipes.update) {
    return null;
  }

  return (
    <>
      <RecipeNavigationGuard />
      <RecipeEditStepper recipeId={recipeId} />
    </>
  );
}

export function RecipeEditPage() {
  return <RecipeEditPageInner />;
}