import { Suspense } from 'react';
import {
  createBrowserRouter,
  RouterProvider as RRDRouterProvider,
} from 'react-router-dom';

import { AuthOutlet } from '@/components/auth-wrapper';
import { Layout } from '@/components/layout/layout';
import { LoginLayout } from '@/components/layout/login-layout';
import { AppLoader } from '@/components/ui/app-loader';
import { ErrorPage } from '@/pages/error-page/error-page';
import LoginPage from '@/pages/login-page/login-page';

const LoadingFallback = () => <AppLoader />;

const router = createBrowserRouter([
  {
    element: (
      <Suspense fallback={<LoadingFallback />}>
        <LoginLayout>
          <LoginPage />
        </LoginLayout>
      </Suspense>
    ),
    errorElement: <ErrorPage />,
    path: '/login',
  },
  {
    HydrateFallback: LoadingFallback,
    children: [
      {
        index: true,
        async lazy() {
          const { HomePage } = await import('../pages/home-page/home-page');

          return {
            Component: HomePage,
            HydrateFallback: LoadingFallback,
          };
        },
      },
      // Users page
      {
        async lazy() {
          const { UsersPagePaginated } = await import('../pages/users-page');
          return {
            Component: UsersPagePaginated,
            HydrateFallback: LoadingFallback,
          };
        },
        path: 'users',
      },
      // License page
      {
        async lazy() {
          const { LicensesPagePaginated } = await import('../pages/licenses-page');
          return {
            Component: LicensesPagePaginated,
            HydrateFallback: LoadingFallback,
          };
        },
        path: 'licenses',
      },
      // Tasks routes
      {
        async lazy() {
          const { TasksPagePaginated } = await import('../pages/tasks-page');
          return {
            Component: TasksPagePaginated,
            HydrateFallback: LoadingFallback,
          };
        },
        path: 'tasks',
      },
      {
        async lazy() {
          const { TaskCreationPage } = await import('../pages/tasks-page/task-creation-page');
          return {
            Component: TaskCreationPage,
            HydrateFallback: LoadingFallback,
          };
        },
        path: 'tasks/create',
      },
      {
        async lazy() {
          const { TaskDetailsPage } = await import('../pages/tasks-page');
          return {
            Component: TaskDetailsPage,
            HydrateFallback: LoadingFallback,
          };
        },
        path: 'tasks/:taskId',
      },
      {
        async lazy() {
          const { TaskEditPage } = await import('../pages/tasks-page/task-edit-page');
          return {
            Component: TaskEditPage,
            HydrateFallback: LoadingFallback,
          };
        },
        path: 'tasks/:taskId/edit',
      },
      {
        async lazy() {
          const { RecipesPagePaginated } = await import('../pages/recipes-page');
          return {
            Component: RecipesPagePaginated,
            HydrateFallback: LoadingFallback,
          };
        },
        path: 'recipes',
      },
      {
        async lazy() {
          const { RecipeCreationPage } = await import('../pages/recipe-creation-page');
          return {
            Component: RecipeCreationPage,
            HydrateFallback: LoadingFallback,
          };
        },
        path: 'recipes/create',
      },
      {
        async lazy() {
          const { RecipeDetailsPage } = await import('../pages/recipes-page/recipe-details-page');
          return {
            Component: RecipeDetailsPage,
            HydrateFallback: LoadingFallback,
          };
        },
        path: 'recipes/:recipeId',
      },
      {
        async lazy() {
          const { RecipeEditPage } = await import('../pages/recipes-page/recipe-edit-page');
          return {
            Component: RecipeEditPage,
            HydrateFallback: LoadingFallback,
          };
        },
        path: 'recipes/:recipeId/edit',
      },
      {
        async lazy() {
          const { ModelsPagePaginated } = await import('../pages/models-page');
          return {
            Component: ModelsPagePaginated,
            HydrateFallback: LoadingFallback,
          };
        },
        path: 'models',
      },
      {
        async lazy() {
          const { ProfilePage } = await import('../pages/profile-page');
          return {
            Component: ProfilePage,
            HydrateFallback: LoadingFallback,
          };
        },
        path: 'profile',
      },
      // Demo routes
      {
        async lazy() {
          const { UnifiedDetectionDemoPage } = await import('../pages/demo/unified-detection-demo-page');
          return {
            Component: UnifiedDetectionDemoPage,
            HydrateFallback: LoadingFallback,
          };
        },
        path: 'demo/unified-detection',
      },
    ],
    element: (
      <Layout>
        <AuthOutlet />
      </Layout>
    ),
    errorElement: <ErrorPage />,
    path: '/',
  },
  {
    async lazy() {
      return {
        Component: () => <ErrorPage defaultCode="404" defaultMessage="Page not found" />,
        HydrateFallback: LoadingFallback,
      };
    },
    path: '*',
  },
]);

export function RouterProvider() {
  return <RRDRouterProvider router={router} />;
}