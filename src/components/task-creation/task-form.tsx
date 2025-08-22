import {
  ActionIcon,
  Alert,
  Badge,
  Button,
  Checkbox,
  Code,
  Group,
  Loader,
  Paper,
  Popover,
  Stack,
  Text,
  TextInput,
  useComputedColorScheme,
  useMantineTheme,
} from '@mantine/core';
import { useForm, zodResolver } from '@mantine/form';
import { notifications } from '@mantine/notifications';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { z } from 'zod';

import { Icons } from '@/components/icons';
import { RecipeFilters } from '@/components/ui/filters/recipe-filters';
import { ServerPaginatedDataTable } from '@/components/ui/server-paginated-data-table';
import { useLocalPagination } from '@/hooks/use-local-pagination';
import { ApiError } from '@/lib/api/index';
import { taskService } from '@/lib/api/task-service';
import { TASK_TYPE_TRANSLATION_KEYS } from '@/lib/constants/task-types';
import { formatRelativeTime } from '@/lib/display-utils';
import { useModelDetails } from '@/lib/queries/model';
import { useRecipesPaginated } from '@/lib/queries/recipe';
import { getTaskTypeColor, highlightSearchTerm } from '@/lib/utils';
import type { RecipeResponse as Recipe } from '@/lib/validator/recipe';
import type { Task } from '@/lib/validator/task';
import type { TaskResultType } from '@/types/task';

// Form validation schema for task creation
const createTaskFormSchema = (t: (key: string) => string) =>
  z.object({
    description: z.string().optional(),
    localPath: z
      .string()
      .min(1, t('tasks:validation.localPathRequired'))
      .refine(
        (path) => {
          // Validate Linux path format

          // Reject Windows-style paths (backslashes)
          if (path.includes('\\')) {
            return false;
          }

          // Reject Windows drive letters (C:, D:, etc.)
          if (/^[A-Za-z]:/.test(path)) {
            return false;
          }

          // Reject invalid characters for Linux paths
          const invalidChars = /[<>"|?*\x00-\x1f]/;
          if (invalidChars.test(path)) {
            return false;
          }

          // Reject paths with double slashes (except at start for network paths)
          if (path.includes('//') && !path.startsWith('//')) {
            return false;
          }

          // Reject paths ending with slash (except root)
          if (path.length > 1 && path.endsWith('/')) {
            return false;
          }

          // Must be absolute path starting with / or relative path
          if (
            !path.startsWith('/') &&
            !path.startsWith('./') &&
            !path.startsWith('../') &&
            path.includes(':')
          ) {
            return false;
          }

          return true;
        },
        {
          message: t('tasks:validation.pathFormatInvalid'),
        }
      ),
    name: z.string().min(1, t('tasks:validation.nameRequired')),
    recipeId: z.string().min(1, t('tasks:validation.recipeRequired')),
    startImmediately: z.boolean(),
  });

type TaskFormValues = z.infer<ReturnType<typeof createTaskFormSchema>>;

interface TaskFormProps {
  mode: 'create' | 'edit';
  task?: Task;
  onSuccess?: (task: Task) => void;
  preSelectedRecipeId?: string;
}

export function TaskForm({ mode, task, onSuccess, preSelectedRecipeId }: TaskFormProps) {
  const { t } = useTranslation(['tasks', 'common', 'recipes']);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const theme = useMantineTheme();
  const computedColorScheme = useComputedColorScheme();
  const isDark = computedColorScheme === 'dark';
  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null);

  // Use local pagination hook to avoid URL state conflicts
  const {
    page,
    pageSize,
    searchTerm,
    onPageChange,
    onPageSizeChange,
    onSearchChange,
    onSearchClear,
    onFilterChange,
    getFilterValue,
    queryParams,
  } = useLocalPagination();

  // Form management with proper edit mode defaults
  const form = useForm<TaskFormValues>({
    initialValues: {
      description: task?.description || '',
      localPath: task?.localPath || task?.videoUrl || '',
      name: task?.name || '',
      recipeId: task?.recipeId || '',
      startImmediately: false, // Always false for edit mode
    },
    validate: zodResolver(createTaskFormSchema(t)),
  });

  // Use paginated recipes query
  const { data: recipesData, isLoading: recipesLoading } = useRecipesPaginated(queryParams);

  // Default empty data if loading
  const paginatedData = recipesData || {
    count: 0,
    next: null,
    previous: null,
    results: [],
  };

  // Load the selected recipe and update form values when task data is available
  useEffect(() => {
    if (mode === 'edit' && task) {
      // Update form values with task data
      form.setValues({
        description: task.description || '',
        localPath: task.localPath || task.videoUrl || '',
        name: task.name || '',
        recipeId: task.recipeId,
        startImmediately: false,
      });

      // For edit mode, we'll fetch the specific recipe by ID separately if needed
      // The DataTable will handle selection when recipes are loaded
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, task]); // Remove 'form' from dependencies to avoid infinite loop

  // Handle pre-selected recipe from navigation state
  useEffect(() => {
    if (mode === 'create' && preSelectedRecipeId) {
      // We'll handle this when recipes are loaded, just set the form values
      form.setFieldValue('recipeId', preSelectedRecipeId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, preSelectedRecipeId]); // Remove 'form' from dependencies to avoid potential issues

  // Sync selectedRecipe state when recipes data loads (for edit mode)
  useEffect(() => {
    if (mode === 'edit' && task?.recipeId && paginatedData.results.length > 0 && !selectedRecipe) {
      const foundRecipe = paginatedData.results.find((r) => r.id === task.recipeId);
      if (foundRecipe) {
        setSelectedRecipe(foundRecipe);
      }
    }
  }, [mode, task?.recipeId, paginatedData.results, selectedRecipe]);

  // Handle recipe selection
  const handleRecipeSelect = useCallback(
    (recipe: Recipe) => {
      setSelectedRecipe(recipe);
      form.setFieldValue('recipeId', recipe.id);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [] // Remove 'form' from dependencies to avoid infinite re-renders
  );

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

  // Define DataTable columns - matching recipe list page
  const dataTableColumns = useMemo(
    () => [
      {
        key: 'checkbox',
        label: '',
        render: (recipe: Recipe) => (
          <Checkbox
            checked={selectedRecipe?.id === recipe.id}
            onChange={() => handleRecipeSelect(recipe)}
            size="sm"
          />
        ),
        width: 60,
      },
      {
        key: 'name',
        label: t('recipes:table.name'),
        render: (recipe: Recipe) => (
          <Text fw={500} size="sm">
            {searchTerm ? highlightSearchTerm(recipe.name, searchTerm) : recipe.name}
          </Text>
        ),
      },
      {
        key: 'taskType',
        label: t('recipes:table.taskType'),
        render: (recipe: Recipe) => {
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
        sortable: true,
        width: 120,
      },
      {
        key: 'updatedAt',
        label: t('recipes:table.updated'),
        render: (recipe: Recipe) => <Text size="sm">{formatRelativeTime(recipe.updatedAt)}</Text>,
        sortable: true,
        width: 120,
      },
      {
        key: 'creator',
        label: t('recipes:table.creator'),
        render: (recipe: Recipe) => <Text size="sm">{recipe.createdBy?.username || '—'}</Text>,
        width: 120,
      },
    ],
    [t, handleRecipeSelect, searchTerm, selectedRecipe] // Use selectedRecipe instead of form.values
  );

  // Create task mutation
  const createTaskMutation = useMutation({
    mutationFn: async (values: TaskFormValues) => {
      // Find the selected recipe to get its taskType
      const recipe = paginatedData.results.find((r) => r.id === values.recipeId);

      const taskData = {
        description: values.description || '',
        localPath: values.localPath,
        name: values.name,
        priority: 'medium' as const,
        recipeId: values.recipeId,
        taskType: (recipe?.taskType?.startsWith('train_detection')
          ? 'train_detection'
          : 'traffic_statistics') as TaskResultType,
      };

      const task = await taskService.createTask(taskData);

      if (values.startImmediately) {
        await taskService.startTask(String(task.id));
      }

      return task;
    },
    onError: (error: unknown) => {
      const message =
        error instanceof ApiError
          ? error.message
          : error instanceof Error
            ? error.message
            : t('common:error.generic');
      notifications.show({
        color: 'red',
        message,
        title: t('tasks:notifications.taskCreateError'),
      });
    },
    onSuccess: (task) => {
      notifications.show({
        color: 'green',
        message: t('tasks:notifications.taskCreatedMessage', { name: task.name }),
        title: t('tasks:notifications.taskCreated'),
      });
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      if (onSuccess) {
        onSuccess(task as Task);
      } else {
        navigate(`/tasks/${task.id}`);
      }
    },
  });

  // Update task mutation
  const updateTaskMutation = useMutation({
    mutationFn: async (values: TaskFormValues) => {
      if (!task) throw new Error('Task not found');

      const updateData = {
        description: values.description,
        // Use numeric recipe ID directly
        folder: values.localPath,

        licenses_id: 1,

        name: values.name,
        recipes_id: parseInt(values.recipeId), // Include folder field for update
      };

      return await taskService.updateTask(task.id, updateData);
    },
    onError: (error: unknown) => {
      const message =
        error instanceof ApiError
          ? error.message
          : error instanceof Error
            ? error.message
            : t('common:error.generic');
      notifications.show({
        color: 'red',
        message,
        title: t('tasks:notifications.taskUpdateError'),
      });
    },
    onSuccess: (updatedTask) => {
      notifications.show({
        color: 'green',
        message: t('tasks:notifications.taskUpdatedMessage', { name: updatedTask.name }),
        title: t('tasks:notifications.taskUpdated'),
      });
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['task', task?.id] });
      if (onSuccess) {
        onSuccess(updatedTask as Task);
      } else {
        navigate(`/tasks/${updatedTask.id}`);
      }
    },
  });

  const handleSubmit = (values: TaskFormValues) => {
    if (mode === 'create') {
      createTaskMutation.mutate(values);
    } else {
      updateTaskMutation.mutate(values);
    }
  };

  const isLoading = createTaskMutation.isPending || updateTaskMutation.isPending;

  return (
    <form onSubmit={form.onSubmit(handleSubmit)}>
      <Stack gap="lg">
        {/* Task Details Section */}
        <Paper
          p="lg"
          radius="md"
          withBorder
          style={{
            backgroundColor: isDark ? theme.colors.dark?.[8] || theme.colors.gray[9] : theme.white,
            borderColor: isDark
              ? theme.colors.dark?.[5] || theme.colors.gray[6]
              : theme.colors.gray[2],
          }}
        >
          <Group grow align="flex-start">
            <Stack gap={0}>
              <TextInput
                label={t('tasks:creation.name')}
                placeholder={t('tasks:creation.namePlaceholder')}
                leftSection={<Icons.File size={16} />}
                size="sm"
                required
                {...form.getInputProps('name')}
              />
            </Stack>

            <Stack gap={0}>
              <TextInput
                label={t('tasks:creation.description')}
                placeholder={t('tasks:creation.descriptionPlaceholder')}
                leftSection={<Icons.FileText size={16} />}
                size="sm"
                {...form.getInputProps('description')}
              />
            </Stack>

            <Stack gap={0}>
              <TextInput
                label={
                  <Group gap="xs" align="center">
                    <Text>{t('tasks:creation.localPath')}</Text>
                    <Text c="red">*</Text>
                    <Popover width={300} position="top" withArrow shadow="md">
                      <Popover.Target>
                        <ActionIcon variant="subtle" size="xs" color="gray">
                          <Icons.InfoCircle size={14} />
                        </ActionIcon>
                      </Popover.Target>
                      <Popover.Dropdown>
                        <Stack gap="xs">
                          <Text size="sm" fw={600}>
                            {t('tasks:creation.localPathPopover.title')}
                          </Text>

                          <div>
                            <Text size="xs" c="green" fw={500} mb={4}>
                              {t('tasks:creation.localPathPopover.validExamples')}
                            </Text>
                            <Stack gap={2}>
                              <Code c="green">
                                {t('tasks:creation.localPathPopover.examples.absolute')}
                              </Code>
                              <Code c="green">
                                {t('tasks:creation.localPathPopover.examples.home')}
                              </Code>
                              <Code c="green">
                                {t('tasks:creation.localPathPopover.examples.relative')}
                              </Code>
                            </Stack>
                          </div>

                          <div>
                            <Text size="xs" c="red" fw={500} mb={4}>
                              {t('tasks:creation.localPathPopover.invalidExamples')}
                            </Text>
                            <Stack gap={2}>
                              <Code c="red">
                                {t('tasks:creation.localPathPopover.examples.windows1')}
                              </Code>
                              <Code c="red">
                                {t('tasks:creation.localPathPopover.examples.windows2')}
                              </Code>
                              <Code c="red">
                                {t('tasks:creation.localPathPopover.examples.doubleSlash')}
                              </Code>
                            </Stack>
                          </div>
                        </Stack>
                      </Popover.Dropdown>
                    </Popover>
                  </Group>
                }
                placeholder="/mnt/raid/video_folder"
                leftSection={<Icons.Folder size={16} />}
                size="sm"
                {...form.getInputProps('localPath')}
              />
            </Stack>
          </Group>
        </Paper>

        {/* Recipe Selection Section */}
        <Paper
          p="lg"
          radius="md"
          withBorder
          style={{
            backgroundColor: isDark ? theme.colors.dark?.[8] || theme.colors.gray[9] : theme.white,
            borderColor: isDark
              ? theme.colors.dark?.[5] || theme.colors.gray[6]
              : theme.colors.gray[2],
          }}
        >
          <Stack gap="md">
            <div>
              <Text size="lg" fw={600} mb={4}>
                {t('tasks:creation.selectRecipe')}
              </Text>
              <Text size="sm" c="dimmed">
                {t('tasks:creation.selectRecipeDescription')}
              </Text>
            </div>

            <div style={{ height: '400px' }}>
              <ServerPaginatedDataTable
                data={paginatedData}
                columns={dataTableColumns}
                loading={recipesLoading}
                height={400}
                emptyMessage={t('tasks:creation.noRecipesAvailable')}
                currentPage={page}
                pageSize={pageSize}
                searchTerm={searchTerm}
                onPageChange={onPageChange}
                onPageSizeChange={onPageSizeChange}
                onSearchChange={onSearchChange}
                onSearchClear={onSearchClear}
                filters={
                  <RecipeFilters
                    recipeKind={getFilterValue('recipe_kind') || undefined}
                    onRecipeKindChange={(value) => onFilterChange('recipe_kind', value || null)}
                    loading={recipesLoading}
                  />
                }
              />
            </div>
          </Stack>
        </Paper>

        {/* Action Section with better layout */}
        <Paper
          p="lg"
          radius="md"
          withBorder
          style={{
            backgroundColor: isDark ? theme.colors.dark?.[8] || theme.colors.gray[9] : theme.white,
            borderColor: isDark
              ? theme.colors.dark?.[5] || theme.colors.gray[6]
              : theme.colors.gray[2],
          }}
        >
          <Group justify="space-between" align="center">
            {/* Left side: Start immediately checkbox */}
            {mode === 'create' && (
              <Checkbox
                label={t('tasks:creation.startImmediately')}
                size="md"
                {...form.getInputProps('startImmediately', {
                  type: 'checkbox',
                })}
              />
            )}

            {/* Right side: Action buttons */}
            <Group gap="sm" ml={mode === 'edit' ? 'auto' : undefined}>
              <Button
                type="button"
                variant="default"
                onClick={() => navigate('/tasks')}
                disabled={isLoading}
                size="md"
              >
                {t('common:cancel')}
              </Button>
              <Button
                type="submit"
                loading={isLoading}
                leftSection={
                  !isLoading &&
                  (mode === 'create' ? <Icons.Plus size={18} /> : <Icons.DeviceFloppy size={18} />)
                }
                disabled={!form.values.recipeId || (mode === 'create' && !form.values.localPath)}
                size="md"
              >
                {isLoading ? (
                  <Group gap="xs">
                    <Loader size="sm" />
                    <span>{t('common:saving')}</span>
                  </Group>
                ) : mode === 'create' ? (
                  t('tasks:creation.createTask')
                ) : (
                  t('tasks:edit.updateTask')
                )}
              </Button>
            </Group>
          </Group>

          {/* Error Alert */}
          {(createTaskMutation.isError || updateTaskMutation.isError) && (
            <Alert variant="light" color="red" icon={<Icons.AlertCircle size={16} />} mt="md">
              <Text size="sm">
                {(createTaskMutation.error instanceof Error
                  ? createTaskMutation.error.message
                  : null) ||
                  (updateTaskMutation.error instanceof Error
                    ? updateTaskMutation.error.message
                    : null) ||
                  t('common:error.generic')}
              </Text>
            </Alert>
          )}
        </Paper>
      </Stack>
    </form>
  );
}
