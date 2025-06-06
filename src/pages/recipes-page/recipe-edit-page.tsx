import { useEffect } from "react";
import { useNavigate,useParams } from "react-router-dom";

import { RecipeEditStepper } from "@/components/recipe-creation/edit-stepper";
import { RecipeNavigationGuard } from "@/components/recipe-creation/navigation-guard";
import { PageLoader } from "@/components/ui";
import { useRBAC } from "@/lib/rbac";

export function RecipeEditPage() {
  const { recipeId } = useParams<{ recipeId: string }>();
  const navigate = useNavigate();
  const { permissions, user } = useRBAC();

  // Check permission
  useEffect(() => {
    if (user && !permissions.recipes.update) {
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
  if (!permissions.recipes.update) {
    return null;
  }

  return (
    <>
      <RecipeNavigationGuard />
      <RecipeEditStepper recipeId={recipeId} />
    </>
  );
}