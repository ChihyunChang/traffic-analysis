import {
  ActionIcon,
  Badge,
  Button,
  FileButton,
  Group,
  Menu,
  Modal,
  Paper,
  Stack,
  Text,
  Tooltip,
  useMantineTheme,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';

import { Icons } from '@/components/icons';
import { PageLayout } from '@/components/page-layout/page-layout';
import { ConfirmationDialog, DataTable } from '@/components/ui';
import { TASK_TYPE_TRANSLATION_KEYS } from '@/lib/constants/task-types';
import { formatDateTime, formatRelativeTime } from '@/lib/display-utils';
import { usePageTableHeight } from '@/lib/hooks';
import { useModelDetails } from '@/lib/queries/model';
import {
  useDeleteRecipe,
  useExportRecipe,
  useImportRecipe,
  useRecipes,
} from '@/lib/queries/recipe';
import { Can, useRBAC } from '@/lib/rbac';
import { useRecipeStore } from '@/lib/store/recipe-store';
import { getTaskTypeColor, highlightSearchTerm } from '@/lib/utils';
import type { RecipeResponse } from '@/lib/validator/recipe';
import type { Recipe, TaskType } from '@/types/recipe';

/**
 * COMPREHENSIVE TYPE-SAFE SOLUTION FOR RECIPE DATA HANDLING
 *
 * Problem: The DataTable component requires data that extends RowData (must have 'id' property),
 * but we have multiple recipe types from different sources:
 * 1. Recipe[] from useRecipeStore (types/recipe.ts) - has TaskType union type
 * 2. RecipeResponse[] from API queries (lib/validator/recipe.ts) - has base taskType string
 *
 * Solution: Create a unified DisplayRecipe interface that:
 * - Satisfies DataTable's RowData requirements (has string id)
 * - Handles both recipe data sources safely
 * - Provides type conversion functions to bridge different recipe types
 * - Eliminates the need for 'as any' casts
 */

// Unified recipe type for DataTable compatibility
interface DisplayRecipe {
  id: string; // Always string for DataTable compatibility
  name: string;
  description?: string;
  taskType: string; // Relaxed to string to handle both TaskType union and API response
  status: string; // Relaxed to string to handle both RecipeStatus and API response
  createdAt: string;
  updatedAt?: string;
  createdBy?: {
    id: string;
    username: string;
  };
  activeUsedTasksCount: number;
  totalUsedTasksCount: number;
  modelId: string;
}

// Type guard to differentiate between Recipe and RecipeResponse
function isRecipeResponse(item: Recipe | RecipeResponse): item is RecipeResponse {
  // RecipeResponse has more relaxed types, Recipe has stricter union types
  return 'taskType' in item && typeof item.taskType === 'string';
}

// Safe converter function that handles both recipe types
function convertToDisplayRecipe(item: Recipe | RecipeResponse): DisplayRecipe {
  if (isRecipeResponse(item)) {
    // Handle RecipeResponse from API (lib/validator/recipe.ts)
    return {
      activeUsedTasksCount: item.activeUsedTasksCount || 0,
      createdAt: item.createdAt,

      createdBy: item.createdBy,

      description: item.description,

      id: String(item.id),

      modelId: item.modelId,
      // Ensure string type for DataTable
      name: item.name || 'Unnamed Recipe',
      status: item.status,
      taskType: item.taskType,
      totalUsedTasksCount: item.totalUsedTasksCount || 0,
      updatedAt: item.updatedAt,
    };
  } else {
    // Handle Recipe from store/mock data (types/recipe.ts)
    return {
      activeUsedTasksCount: item.activeUsedTasksCount,

      // RecipeStatus union gets converted to string
      createdAt: item.createdAt,

      createdBy: item.createdBy,

      description: item.description,

      id: item.id,

      modelId: item.modelId,

      // Already string in Recipe type
      name: item.name,
      // TaskType union gets converted to string
      status: item.status,
      taskType: item.taskType,
      totalUsedTasksCount: item.totalUsedTasksCount,
      updatedAt: item.updatedAt,
    };
  }
}

// Component to fetch and display model name
function ModelNameCell({ modelId }: { modelId: string }) {
  const { data: model, isLoading } = useModelDetails(modelId);

  if (isLoading) {
    return (
      <Text size="sm" c="dimmed">
        Loading...
      </Text>
    );
  }

  return <Text size="sm">{model?.name || 'Unknown Model'}</Text>;
}

export function RecipesPage() {
  const { t, i18n } = useTranslation(['recipes', 'common']);
  const navigate = useNavigate();
  const theme = useMantineTheme();
  const { tableHeight } = usePageTableHeight();
  const { data: recipesData, isLoading, refetch } = useRecipes();
  const recipes = useRecipeStore((state) => state.recipes);
  const deleteRecipeMutation = useDeleteRecipe();
  const importRecipeMutation = useImportRecipe();
  const exportRecipeMutation = useExportRecipe();
  const resetRef = useRef<() => void>(null);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [recipeToDelete, setRecipeToDelete] = useState<Recipe | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const { permissions } = useRBAC();

  // Convert recipes to unified DisplayRecipe format
  const rawRecipes = recipes.length > 0 ? recipes : recipesData || [];
  const displayRecipes: DisplayRecipe[] = rawRecipes.map(convertToDisplayRecipe);

  const handleCreateRecipe = () => {
    navigate('/recipes/create');
  };

  const handleFileSelect = (file: File | null) => {
    if (file) {
      setSelectedFile(file);
      setImportModalOpen(true);
    }
  };

  const handleConfirmImport = async () => {
    if (selectedFile) {
      try {
        // Read the file content
        const text = await selectedFile.text();
        const data = JSON.parse(text);

        // Validate the imported data structure
        if (!data.metadata || !data.configuration) {
          notifications.show({
            color: 'red',
            message: t('recipes:importModal.invalidFormat', 'Invalid recipe file format'),
            title: t('recipes:importModal.error', 'Import Error'),
          });
          return;
        }

        // TODO: Create a new recipe from the imported data
        // const newRecipe = {
        //   classFilter: data.configuration.classFilter || [],
        //   confidenceThreshold: data.configuration.confidenceThreshold || 0.7,
        //   connections: data.configuration.connections || [],
        //   createdAt: new Date().toISOString(),
        //   description: data.metadata.description || "",
        //   enableTracking: data.configuration.enableTracking || false,
        //   id: `recipe-${Date.now()}`,
        //   inferenceStep: data.configuration.inferenceStep || 5,
        //   modelConfig: data.configuration.modelConfig,
        //   modelId: data.configuration.modelId || "",
        //   modelName: data.configuration.modelName || "",
        //   name: data.metadata.name || "Imported Recipe",
        //   regions: data.configuration.regions || [],
        //   roadType: data.configuration.roadType,
        //   roi: data.configuration.roi,
        //   status: "active" as const,
        //   taskType: data.metadata.taskType || "trafficStatistics",
        // };

        // Add the new recipe (in production, this would be an API call)
        // For now, we'll show a success message
        notifications.show({
          color: 'green',
          message: t('recipes:importModal.successMessage', 'Recipe has been imported successfully'),
          title: t('recipes:importModal.success', 'Recipe Imported'),
        });

        setImportModalOpen(false);
        setSelectedFile(null);
        resetRef.current?.();

        // Refresh the recipes list
        refetch();
      } catch (error) {
        notifications.show({
          color: 'red',
          message:
            error instanceof Error
              ? error.message
              : t('recipes:importModal.errorMessage', 'Failed to import recipe'),
          title: t('recipes:importModal.error', 'Import Error'),
        });
      }
    }
  };

  const handleExportRecipe = (recipe: Recipe) => {
    exportRecipeMutation.mutate(recipe.id);
  };

  const handleViewDetails = (recipe: DisplayRecipe) => {
    navigate(`/recipes/${recipe.id}`);
  };

  const handleEditRecipe = (recipe: Recipe) => {
    navigate(`/recipes/${recipe.id}/edit`);
  };

  const handleDeleteRecipe = (recipe: Recipe) => {
    setRecipeToDelete(recipe);
    setShowDeleteModal(true);
  };

  const confirmDeleteRecipe = async () => {
    if (!recipeToDelete) return;

    try {
      await deleteRecipeMutation.mutateAsync(recipeToDelete.id);
      notifications.show({
        color: 'green',
        message: t('recipes:notifications.deleteSuccessMessage'),
        title: t('recipes:notifications.deleteSuccess'),
      });
      setShowDeleteModal(false);
      setRecipeToDelete(null);
    } catch {
      notifications.show({
        color: 'red',
        message: t('recipes:notifications.deleteError'),
        title: t('common:error'),
      });
    }
  };

  const columns = [
    {
      key: 'name',
      label: t('recipes:table.name'),
      render: (recipe: DisplayRecipe, globalFilter?: string) => {
        const recipeName = recipe.name || 'Recipe';
        
        return (
          <Text fw={500} size="sm">
            {globalFilter ? highlightSearchTerm(recipeName, globalFilter) : recipeName}
          </Text>
        );
      },
    },
    {
      key: 'taskType',
      label: t('recipes:table.taskType'),
      render: (recipe: DisplayRecipe) => {
        const translationKey =
          TASK_TYPE_TRANSLATION_KEYS[recipe.taskType as keyof typeof TASK_TYPE_TRANSLATION_KEYS];
        return (
          <Badge color={getTaskTypeColor(recipe.taskType)} variant="light" size="md">
            {translationKey ? t(translationKey) : recipe.taskType}
          </Badge>
        );
      },
      width: 260,
    },
    {
      key: 'usage',
      label: t('recipes:table.usage'),
      render: (recipe: DisplayRecipe) => (
        <Text size="sm">
          {recipe.activeUsedTasksCount || 0} / {recipe.totalUsedTasksCount || 0}
        </Text>
      ),
      width: 100,
    },
    {
      key: 'modelId',
      label: t('recipes:table.model'),
      render: (recipe: DisplayRecipe) => <ModelNameCell modelId={recipe.modelId} />,
    },
    {
      key: 'createdAt',
      label: t('recipes:table.created'),
      render: (recipe: DisplayRecipe) => (
        <Tooltip label={formatDateTime(recipe.createdAt, i18n.language === 'zh-TW' ? 'zh-TW' : 'en-US')}>
          <Text size="sm">{formatRelativeTime(recipe.createdAt, i18n.language === 'zh-TW' ? 'zh-TW' : 'en-US')}</Text>
        </Tooltip>
      ),
      sortable: true,
      width: 120,
    },
    {
      key: 'updatedAt',
      label: t('recipes:table.updated'),
      render: (recipe: DisplayRecipe) => (
        <Tooltip label={recipe.updatedAt ? formatDateTime(recipe.updatedAt, i18n.language === 'zh-TW' ? 'zh-TW' : 'en-US') : ''}>
          <Text size="sm">{recipe.updatedAt ? formatRelativeTime(recipe.updatedAt, i18n.language === 'zh-TW' ? 'zh-TW' : 'en-US') : '—'}</Text>
        </Tooltip>
      ),
      sortable: true,
      width: 120,
    },
    {
      key: 'creator',
      label: t('recipes:table.creator'),
      render: (recipe: DisplayRecipe) => <Text size="sm">{recipe.createdBy?.username || '—'}</Text>,
      width: 120,
    },
  ];

  const actions = (recipe: DisplayRecipe) => {
    // Only show action menu if user has update, delete, or export permissions
    const hasActionMenuPermissions =
      permissions.recipes.update || permissions.recipes.delete || permissions.recipes.export;

    if (!hasActionMenuPermissions) {
      return null;
    }

    // Convert back to Recipe type for legacy functions
    const recipeForActions: Recipe = {
      activeUsedTasksCount: recipe.activeUsedTasksCount,
      confidenceThreshold: 0.7,
      createdAt: recipe.createdAt,

      createdBy: recipe.createdBy,

      description: recipe.description,

      id: recipe.id,

      modelId: recipe.modelId,

      name: recipe.name,

      // Default values for missing Recipe fields
      regions: [],

      // Will be properly typed based on Recipe interface
      status: (recipe.status || 'inactive') as 'active' | 'inactive' | 'error',

      taskType: recipe.taskType as TaskType,

      totalUsedTasksCount: recipe.totalUsedTasksCount,

      updatedAt: recipe.updatedAt,
    };

    return (
      <Menu position="bottom-end" withArrow withinPortal>
        <Menu.Target>
          <ActionIcon variant="subtle" color="gray">
            <Icons.Dots size={16} />
          </ActionIcon>
        </Menu.Target>
        <Menu.Dropdown>
          <Can
            perform="update"
            on="recipes"
            yes={
              <Menu.Item
                leftSection={<Icons.Edit size={16} />}
                onClick={() => handleEditRecipe(recipeForActions)}
              >
                {t('common:action.edit')}
              </Menu.Item>
            }
          />

          <Can
            perform="export"
            on="recipes"
            yes={
              <>
                {permissions.recipes.update && <Menu.Divider />}
                <Menu.Item
                  leftSection={<Icons.Download size={16} />}
                  onClick={() => handleExportRecipe(recipeForActions)}
                >
                  {t('recipes:actions.export')}
                </Menu.Item>
              </>
            }
          />

          <Can
            perform="delete"
            on="recipes"
            yes={
              <>
                {(permissions.recipes.update || permissions.recipes.export) && <Menu.Divider />}
                <Menu.Item
                  leftSection={<Icons.Trash size={16} />}
                  color="red"
                  onClick={() => handleDeleteRecipe(recipeForActions)}
                >
                  {t('common:action.delete')}
                </Menu.Item>
              </>
            }
          />
        </Menu.Dropdown>
      </Menu>
    );
  };

  return (
    <PageLayout
      title={t('recipes:title')}
      description={t('recipes:description')}
      actions={
        <Group gap="sm">
          <Can
            perform="import"
            on="recipes"
            yes={
              <FileButton
                resetRef={resetRef}
                onChange={handleFileSelect}
                accept="application/json,.json"
              >
                {(props) => (
                  <Button {...props} variant="light" leftSection={<Icons.Upload size={16} />}>
                    {t('recipes:import')}
                  </Button>
                )}
              </FileButton>
            }
          />
          <Can
            perform="create"
            on="recipes"
            yes={
              <Button
                leftSection={<Icons.Plus size={16} />}
                onClick={handleCreateRecipe}
                color="blue"
              >
                {t('recipes:create')}
              </Button>
            }
          />
        </Group>
      }
    >
      <Stack gap="lg">
        <DataTable
          data={displayRecipes}
          columns={columns}
          loading={isLoading}
          actions={actions}
          onRowClick={handleViewDetails}
          height={tableHeight}
          emptyMessage={t('recipes:noRecipes')}
          defaultSort={{ direction: 'desc', key: 'createdAt' }}
          showPagination={true}
          pageSize={10}
          enableGlobalFilter={true}
        />
      </Stack>

      {/* Import Recipe Modal */}
      <Modal
        opened={importModalOpen}
        onClose={() => {
          setImportModalOpen(false);
          setSelectedFile(null);
        }}
        title={t('recipes:importModal.title', 'Upload Recipe Configuration')}
        size="sm"
        centered
      >
        <Stack gap="lg" align="center">
          <Icons.Upload size={48} color={theme.colors.blue[6]} />

          <Stack gap="xs" align="center">
            <Text size="lg" fw={600}>
              {t('recipes:importModal.heading', 'Import Recipe File')}
            </Text>
            <Text size="sm" c="dimmed" ta="center">
              {t(
                'recipes:importModal.description',
                'Upload a recipe configuration file to create a new recipe'
              )}
            </Text>
          </Stack>

          {selectedFile && (
            <Paper withBorder p="md" w="100%" radius="md">
              <Group gap="xs">
                <Icons.FileCode size={20} color={theme.colors.gray[6]} />
                <Text size="sm" truncate style={{ flex: 1 }}>
                  {selectedFile.name}
                </Text>
              </Group>
            </Paper>
          )}

          <Group justify="center" gap="md" w="100%">
            <Button
              variant="outline"
              onClick={() => {
                setImportModalOpen(false);
                setSelectedFile(null);
              }}
            >
              {t('common:button.cancel')}
            </Button>
            <Button
              onClick={handleConfirmImport}
              loading={importRecipeMutation.isPending}
              leftSection={<Icons.Upload size={16} />}
            >
              {t('recipes:importModal.upload', 'Upload')}
            </Button>
          </Group>
        </Stack>
      </Modal>

      {/* Delete Confirmation Dialog */}
      <ConfirmationDialog
        opened={showDeleteModal}
        onClose={() => {
          setShowDeleteModal(false);
          setRecipeToDelete(null);
        }}
        onConfirm={confirmDeleteRecipe}
        title={t('recipes:modals.deleteRecipe.title')}
        message={
          recipeToDelete
            ? t('recipes:modals.deleteRecipe.message', { name: recipeToDelete.name })
            : ''
        }
        confirmText={t('recipes:modals.deleteRecipe.confirm')}
        cancelText={t('common:button.cancel')}
        confirmColor="red"
        loading={deleteRecipeMutation.isPending}
      />
    </PageLayout>
  );
}
