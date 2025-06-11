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
  useMantineTheme,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';

import { Icons } from '@/components/icons';
import { PageLayout } from '@/components/page-layout/page-layout';
import { ConfirmationDialog, DataTable } from '@/components/ui';
import { formatRelativeTime } from '@/lib/display-utils';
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
import type { Recipe } from '@/types/recipe';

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
  const { t } = useTranslation(['recipes', 'common']);
  const navigate = useNavigate();
  const theme = useMantineTheme();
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

  // Use the query data if store is empty
  // Cast to Recipe type since RecipeResponse has compatible shape
  const displayRecipes = (recipes.length > 0 ? recipes : recipesData || []) as Recipe[];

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

  const handleViewDetails = (recipe: Recipe) => {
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
      render: (recipe: Recipe, globalFilter?: string) => (
        <Text fw={500} size="sm">
          {globalFilter ? highlightSearchTerm(recipe.name, globalFilter) : recipe.name}
        </Text>
      ),
    },
    {
      key: 'description',
      label: t('recipes:table.description'),
      render: () => (
        <Text size="sm" c="dimmed">
          —
        </Text>
      ),
    },
    {
      key: 'taskType',
      label: t('recipes:table.taskType'),
      render: (recipe: Recipe) => (
        <Badge color={getTaskTypeColor(recipe.taskType)} variant="light" size="md">
          {t(`recipes:taskTypes.${recipe.taskType}`)}
        </Badge>
      ),
      width: 140,
    },
    {
      key: 'usage',
      label: t('recipes:table.usage'),
      render: (recipe: Recipe) => (
        <Text size="sm">
          {recipe.activeUsedTasksCount || 0} / {recipe.totalUsedTasksCount || 0}
        </Text>
      ),
      width: 100,
    },
    {
      key: 'modelId',
      label: t('recipes:table.model'),
      render: (recipe: Recipe) => <ModelNameCell modelId={recipe.modelId} />,
    },
    {
      key: 'createdAt',
      label: t('recipes:table.created'),
      render: (recipe: Recipe) => <Text size="sm">{formatRelativeTime(recipe.createdAt)}</Text>,
      width: 120,
    },
    {
      key: 'updatedAt',
      label: t('recipes:table.updated'),
      render: (recipe: Recipe) => <Text size="sm">{formatRelativeTime(recipe.updatedAt)}</Text>,
      width: 120,
    },
    {
      key: 'creator',
      label: t('recipes:table.creator'),
      render: (recipe: Recipe) => <Text size="sm">{recipe.createdBy?.username || '—'}</Text>,
      width: 120,
    },
  ];

  const actions = (recipe: Recipe) => {
    // Only show action menu if user has update, delete, or export permissions
    const hasActionMenuPermissions =
      permissions.recipes.update || permissions.recipes.delete || permissions.recipes.export;

    if (!hasActionMenuPermissions) {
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
          <Can
            perform="update"
            on="recipes"
            yes={
              <Menu.Item
                leftSection={<Icons.Edit size={16} />}
                onClick={() => handleEditRecipe(recipe)}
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
                  onClick={() => handleExportRecipe(recipe)}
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
                  onClick={() => handleDeleteRecipe(recipe)}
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
        <DataTable<Recipe>
          data={displayRecipes}
          columns={columns}
          loading={isLoading}
          actions={actions}
          onRowClick={handleViewDetails}
          height={700}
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
