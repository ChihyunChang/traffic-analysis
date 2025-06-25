import {
  ActionIcon,
  Badge,
  Box,
  Button,
  Divider,
  FileButton,
  Group,
  Menu,
  Modal,
  Paper,
  Stack,
  Text,
  useComputedColorScheme,
  useMantineTheme,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';

import { Icons } from '@/components/icons';
import { PageLayout } from '@/components/page-layout/page-layout';
import { ConfirmationDialog } from '@/components/ui';
import { RecipeFilters } from '@/components/ui/filters';
import { ServerPaginatedDataTable } from '@/components/ui/server-paginated-data-table';
import { usePagination } from '@/hooks/use-pagination';
import { TASK_TYPE_TRANSLATION_KEYS } from '@/lib/constants/task-types';
import { formatRelativeTime } from '@/lib/display-utils';
import { usePageTableHeight } from '@/lib/hooks';
import { useModelDetails } from '@/lib/queries/model';
import {
  useDeleteRecipe,
  useExportRecipe,
  useImportRecipe,
  useRecipesPaginated,
} from '@/lib/queries/recipe';
import { Can, useRBAC } from '@/lib/rbac';
import { getTaskTypeColor, highlightSearchTerm } from '@/lib/utils';
import type { RecipeResponse } from '@/lib/validator/recipe';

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

export function RecipesPagePaginated() {
  const { t, i18n } = useTranslation(['recipes', 'common']);
  const navigate = useNavigate();
  const theme = useMantineTheme();
  const computedColorScheme = useComputedColorScheme();
  const isDark = computedColorScheme === 'dark';
  const { tableHeight } = usePageTableHeight();

  // Use pagination hook
  const {
    page,
    pageSize,
    debouncedSearchTerm,
    ordering,
    onPageChange,
    onPageSizeChange,
    onSearchChange,
    onSearchClear,
    onSortingChange,
    onFilterChange,
    getFilterValue,
    queryParams,
  } = usePagination();

  // Use paginated recipes query
  const { data: recipesData, isLoading, refetch } = useRecipesPaginated(queryParams);

  const deleteRecipeMutation = useDeleteRecipe();
  const importRecipeMutation = useImportRecipe();
  const exportRecipeMutation = useExportRecipe();
  const resetRef = useRef<() => void>(null);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [recipeToDelete, setRecipeToDelete] = useState<RecipeResponse | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const { permissions } = useRBAC();

  // Default empty data if loading
  const paginatedData = recipesData || {
    count: 0,
    next: null,
    previous: null,
    results: [],
  };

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
        // Use the import mutation to upload the file directly
        await importRecipeMutation.mutateAsync(selectedFile);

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

  const handleExportRecipe = (recipe: RecipeResponse) => {
    exportRecipeMutation.mutate(recipe.id);
  };

  const handleViewDetails = (recipe: RecipeResponse) => {
    navigate(`/recipes/${recipe.id}`);
  };

  const handleEditRecipe = (recipe: RecipeResponse) => {
    navigate(`/recipes/${recipe.id}/edit`);
  };

  const handleDeleteRecipe = (recipe: RecipeResponse) => {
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
      refetch(); // Refresh data after deletion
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
      render: (recipe: RecipeResponse, searchTerm?: string) => {
        const recipeName = recipe.name || 'Recipe';

        return (
          <Text fw={500} size="sm">
            {searchTerm ? highlightSearchTerm(recipeName, searchTerm) : recipeName}
          </Text>
        );
      },
      sortable: true,
    },
    {
      key: 'taskType',
      label: t('recipes:table.taskType'),
      render: (recipe: RecipeResponse) => {
        const translationKey =
          TASK_TYPE_TRANSLATION_KEYS[recipe.taskType as keyof typeof TASK_TYPE_TRANSLATION_KEYS];
        return (
          <Badge color={getTaskTypeColor(recipe.taskType)} variant="light" size="md">
            {translationKey ? t(translationKey) : recipe.taskType}
          </Badge>
        );
      },
      sortable: false,
      width: 260,
    },
    {
      key: 'usage',
      label: t('recipes:table.usage'),
      render: (recipe: RecipeResponse) => (
        <Text size="sm">
          {recipe.activeUsedTasksCount || 0} / {recipe.totalUsedTasksCount || 0}
        </Text>
      ),
      sortable: false,
      width: 100,
    },
    {
      key: 'modelId',
      label: t('recipes:table.model'),
      render: (recipe: RecipeResponse) => <ModelNameCell modelId={recipe.modelId} />,
      sortable: false,
    },
    {
      key: 'createdAt',
      label: t('recipes:table.created'),
      render: (recipe: RecipeResponse) => {
        const locale = i18n.language === 'zh-TW' ? 'zh-TW' : 'en-US';
        return <Text size="sm">{formatRelativeTime(recipe.createdAt, locale)}</Text>;
      },
      sortable: true,
      width: 120,
    },
    {
      key: 'updatedAt',
      label: t('recipes:table.updated'),
      render: (recipe: RecipeResponse) => {
        const locale = i18n.language === 'zh-TW' ? 'zh-TW' : 'en-US';
        return <Text size="sm">{formatRelativeTime(recipe.updatedAt, locale)}</Text>;
      },
      sortable: true,
      width: 120,
    },
    {
      key: 'creator',
      label: t('recipes:table.creator'),
      render: (recipe: RecipeResponse) => (
        <Text size="sm">{recipe.createdBy?.username ?? '—'}</Text>
      ),
      sortable: false,
      width: 120,
    },
  ];

  const actions = (recipe: RecipeResponse) => {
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
      {/* Server-side Paginated Data Table */}
      <ServerPaginatedDataTable
        data={paginatedData}
        columns={columns}
        loading={isLoading}
        actions={actions}
        onRowClick={handleViewDetails}
        height={tableHeight}
        emptyMessage={t('recipes:noRecipes')}
        currentPage={page}
        pageSize={pageSize}
        searchTerm={debouncedSearchTerm}
        ordering={ordering}
        onPageChange={onPageChange}
        onPageSizeChange={onPageSizeChange}
        onSearchChange={onSearchChange}
        onSearchClear={onSearchClear}
        onSortingChange={onSortingChange}
        filters={
          <RecipeFilters
            recipeKind={getFilterValue('recipe_kind')}
            onRecipeKindChange={(value) => onFilterChange('recipe_kind', value)}
            loading={isLoading}
          />
        }
      />

      {/* Import Recipe Modal */}
      <Modal
        opened={importModalOpen}
        onClose={() => {
          setImportModalOpen(false);
          setSelectedFile(null);
        }}
        title={
          <Text
            size="xl"
            fw={700}
            c={isDark ? 'gray.0' : 'gray.9'}
            ta="center"
            style={{ width: '100%' }}
          >
            {t('recipes:importModal.title', 'Upload Recipe Configuration')}
          </Text>
        }
        size="sm"
        centered
        styles={{
          body: {
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            padding: 0,
          },
          content: {
            display: 'flex',
            flexDirection: 'column',
          },
          header: {
            borderBottom: 'none',
            paddingBottom: theme.spacing.md,
          },
          inner: {
            padding: 0,
          },
        }}
      >
        <Box style={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0 }}>
          <Divider mb="lg" mx="1rem" style={{ flexShrink: 0 }} />

          {/* Scrollable content */}
          <Box
            style={{
              flex: '1 1 auto',
              maxHeight: '100%',
              minHeight: 0,
              overflowX: 'hidden',
              overflowY: 'auto',
            }}
            px="1rem"
            py="md"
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
                  <Group justify="space-between">
                    <Group gap="xs">
                      <Icons.FileText size={20} />
                      <Text size="sm" fw={500}>
                        {selectedFile.name}
                      </Text>
                    </Group>
                    <Text size="xs" c="dimmed">
                      {(selectedFile.size / 1024).toFixed(1)} KB
                    </Text>
                  </Group>
                </Paper>
              )}
            </Stack>
          </Box>

          {/* Fixed footer */}
          <Box
            style={{
              backgroundColor: isDark ? theme.colors.dark?.[7] : theme.white,
              borderTop: `1px solid ${isDark ? theme.colors.dark?.[4] : theme.colors.gray[2]}`,
              flexShrink: 0,
              paddingTop: `${theme.spacing.sm}`,
            }}
          >
            <Group justify="flex-end">
              <Button
                variant="outline"
                onClick={() => {
                  setImportModalOpen(false);
                  setSelectedFile(null);
                }}
              >
                {t('common:action.cancel')}
              </Button>
              <Button
                onClick={handleConfirmImport}
                disabled={!selectedFile}
                loading={importRecipeMutation.isPending}
              >
                {t('recipes:import')}
              </Button>
            </Group>
          </Box>
        </Box>
      </Modal>

      {/* Delete Confirmation Modal */}
      <ConfirmationDialog
        opened={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        onConfirm={confirmDeleteRecipe}
        title={t('recipes:modals.deleteRecipe.title')}
        message={t('recipes:modals.deleteRecipe.message', {
          name: recipeToDelete?.name || '',
        })}
        confirmText={t('recipes:modals.deleteRecipe.confirm')}
        confirmColor="red"
        loading={deleteRecipeMutation.isPending}
      />
    </PageLayout>
  );
}
