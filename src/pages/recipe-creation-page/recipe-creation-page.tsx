import { useEffect } from "react";
import { useNavigate } from "react-router-dom";

import { RecipeStepper } from "../../components/recipe-creation";
import { RecipeNavigationGuard } from "../../components/recipe-creation/navigation-guard";
import { useRBAC } from "../../lib/rbac";
import { useRecipeStore } from "../../lib/store/recipe-store";
import { PageLoader } from "../../components/ui";

export function RecipeCreationPage() {
  const { resetForm, isDirty } = useRecipeStore();
  const navigate = useNavigate();
  const { permissions, user } = useRBAC();

  // Check permission
  useEffect(() => {
    if (user && !permissions.recipes.create) {
      navigate('/recipes');
    }
  }, [permissions, navigate, user]);

  // Show loader while checking permissions
  if (!user) {
    return <PageLoader />;
  }

  // Prevent access if no permission
  if (!permissions.recipes.create) {
    return null;
  }

  // Handle browser navigation (back/forward buttons)
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (isDirty) {
        e.preventDefault();
        e.returnValue = "";
      }
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [isDirty]);

  // Clean up store when component unmounts
  useEffect(() => {
    return () => {
      // Only reset if navigation was confirmed
      const isConfirmed = sessionStorage.getItem("recipe-navigation-confirmed");
      if (isConfirmed === "true") {
        resetForm();
        sessionStorage.removeItem("recipe-navigation-confirmed");
      }
    };
  }, [resetForm]);

  return (
    <>
      <RecipeNavigationGuard />
      <RecipeStepper />
    </>
  );
}
