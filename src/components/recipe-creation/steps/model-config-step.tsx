import type { MantineTheme } from '@mantine/core';
import {
  ActionIcon,
  Alert,
  Badge,
  Box,
  Button,
  Center,
  Checkbox,
  Group,
  Loader,
  Paper,
  ScrollArea,
  Select,
  Stack,
  Table,
  Tabs,
  Text,
  TextInput,
  Tooltip,
  useComputedColorScheme,
  useMantineTheme,
} from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { ConfirmationDialog } from '@/components/ui';
import { formatRelativeTime, formatTableTimestamp } from '@/lib/display-utils';
import { highlightSearchTerm } from '@/lib/utils';

import { useCreateModel, useDeleteModel, useModels } from '../../../lib/queries/model';
import type { Model } from '../../../lib/store/model-store';
import { useRecipeStore } from '../../../lib/store/recipe-store';
import type { ModelConfig, UIModelLabel } from '../../../lib/validator/model';
import { Icons } from '../../icons';
import { LabelEditor } from '../../model-config-editor/label-editor';
import { ModelUploadDialog } from '../../model-config-editor/model-upload-dialog';

// Constants
const ITEMS_PER_PAGE_OPTIONS = [
  { label: '10', value: '10' },
  { label: '20', value: '20' },
  { label: '50', value: '50' },
];

const TABLE_HEIGHT = 400;

// Types
interface ModelTableRowProps {
  model: Model;
  isSelected: boolean;
  onSelect: (model: Model) => void;
  onDelete: (model: Model) => void;
  searchQuery: string;
  theme: MantineTheme;
  isDark: boolean;
  i18nLanguage: string;
}

interface PaginationControlsProps {
  currentPage: number;
  totalPages: number;
  pageSize: number;
  totalItems: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
}

// Sub-components
const ModelTableRow: React.FC<ModelTableRowProps> = React.memo(
  ({ model, isSelected, onSelect, onDelete, searchQuery, theme, isDark, i18nLanguage }) => {
    const { t } = useTranslation(['models', 'common']);

    const handleRowClick = useCallback(() => {
      onSelect(model);
    }, [model, onSelect]);

    const handleCheckboxClick = useCallback((e: React.MouseEvent) => {
      e.stopPropagation();
    }, []);

    const handleDelete = useCallback(
      (e: React.MouseEvent) => {
        e.stopPropagation();
        onDelete(model);
      },
      [model, onDelete]
    );

    return (
      <Table.Tr
        onClick={handleRowClick}
        style={{
          backgroundColor: isSelected
            ? isDark
              ? theme.colors.blue[9]
              : theme.colors.blue[0]
            : undefined,
          cursor: 'pointer',
        }}
      >
        <Table.Td
          style={{
            borderBottom: `1px solid ${isDark ? theme.colors.dark?.[5] || theme.colors.gray[6] : theme.colors.gray[2]}`,
            padding: '0.75rem 0.25rem 0.75rem 0.75rem',
            verticalAlign: 'middle',
          }}
        >
          <div style={{ cursor: 'pointer' }}>
            <Checkbox
              checked={isSelected}
              onChange={handleRowClick}
              onClick={handleCheckboxClick}
              styles={{
                input: { cursor: 'pointer' },
                label: { cursor: 'pointer' },
              }}
            />
          </div>
        </Table.Td>
        <Table.Td
          style={{
            borderBottom: `1px solid ${isDark ? theme.colors.dark?.[5] || theme.colors.gray[6] : theme.colors.gray[2]}`,
            padding: '0.75rem 0.5rem',
            verticalAlign: 'middle',
          }}
        >
          <Text fw={500} size="sm">
            {searchQuery
              ? highlightSearchTerm(model.name, searchQuery, { isDark, theme })
              : model.name}
          </Text>
        </Table.Td>
        <Table.Td
          style={{
            borderBottom: `1px solid ${isDark ? theme.colors.dark?.[5] || theme.colors.gray[6] : theme.colors.gray[2]}`,
            padding: '0.75rem 0.5rem',
            verticalAlign: 'middle',
          }}
        >
          <Group gap="xs">
            <Badge
              color={
                model.kind === 'intersection' || model.task === 'trafficStatistics'
                  ? 'blue'
                  : model.kind === 'train' || model.task === 'trainDetection'
                    ? 'green'
                    : 'gray'
              }
              variant="light"
              size="md"
            >
              {model.kind === 'intersection'
                ? t('common:taskType.intersection')
                : model.kind === 'train'
                  ? t('common:taskType.train')
                  : model.task === 'trafficStatistics'
                    ? t('common:taskType.trafficStatistics')
                    : model.task === 'trainDetection'
                      ? t('common:taskType.trainDetection')
                      : model.type}
            </Badge>
          </Group>
        </Table.Td>
        <Table.Td
          style={{
            borderBottom: `1px solid ${isDark ? theme.colors.dark?.[5] || theme.colors.gray[6] : theme.colors.gray[2]}`,
            padding: '0.75rem 0.5rem',
            verticalAlign: 'middle',
          }}
        >
          <Tooltip label={formatTableTimestamp(model.createdAt, true, i18nLanguage)} withArrow>
            <Text size="sm" c="dimmed">
              {formatRelativeTime(model.createdAt, i18nLanguage)}
            </Text>
          </Tooltip>
        </Table.Td>
        <Table.Td
          style={{
            borderBottom: `1px solid ${isDark ? theme.colors.dark?.[5] || theme.colors.gray[6] : theme.colors.gray[2]}`,
            padding: '0.75rem 0.5rem',
            verticalAlign: 'middle',
          }}
        >
          {model.updatedAt ? (
            <Tooltip label={formatTableTimestamp(model.updatedAt, true, i18nLanguage)} withArrow>
              <Text size="sm" c="dimmed">
                {formatRelativeTime(model.updatedAt, i18nLanguage)}
              </Text>
            </Tooltip>
          ) : (
            <Text size="sm" c="dimmed">
              —
            </Text>
          )}
        </Table.Td>
        <Table.Td
          style={{
            borderBottom: `1px solid ${isDark ? theme.colors.dark?.[5] || theme.colors.gray[6] : theme.colors.gray[2]}`,
            padding: '0.75rem 0.5rem',
            verticalAlign: 'middle',
          }}
        >
          <Text size="sm" c="dimmed">
            {model.creator || '—'}
          </Text>
        </Table.Td>
        <Table.Td
          style={{
            borderBottom: `1px solid ${isDark ? theme.colors.dark?.[5] || theme.colors.gray[6] : theme.colors.gray[2]}`,
            padding: '0.75rem 0.5rem',
            verticalAlign: 'middle',
          }}
        >
          <Group gap="xs" justify="center">
            <Tooltip label={t('common:action.delete')} withArrow>
              <ActionIcon size="sm" variant="subtle" color="red" onClick={handleDelete}>
                <Icons.Trash size={16} />
              </ActionIcon>
            </Tooltip>
          </Group>
        </Table.Td>
      </Table.Tr>
    );
  }
);

ModelTableRow.displayName = 'ModelTableRow';

const PaginationControls: React.FC<PaginationControlsProps> = ({
  currentPage,
  totalPages,
  pageSize,
  totalItems,
  onPageChange,
  onPageSizeChange,
}) => {
  const { t } = useTranslation('models');

  const startItem = (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(currentPage * pageSize, totalItems);

  return (
    <Group justify="space-between">
      <Text size="sm" c="dimmed">
        {t('models:recipeCreation.pagination.showing', {
          from: startItem,
          to: endItem,
          total: totalItems,
        })}
      </Text>

      <Group gap="xs" align="center">
        <Group gap={4}>
          <ActionIcon
            onClick={() => onPageChange(1)}
            disabled={currentPage === 1}
            variant="default"
            size="sm"
          >
            <Icons.ChevronsLeft size={14} />
          </ActionIcon>
          <ActionIcon
            onClick={() => onPageChange(currentPage - 1)}
            disabled={currentPage === 1}
            variant="default"
            size="sm"
          >
            <Icons.ChevronLeft size={14} />
          </ActionIcon>

          <Text size="sm" fw={500} px="sm" style={{ minWidth: 60, textAlign: 'center' }}>
            {currentPage} / {totalPages}
          </Text>

          <ActionIcon
            onClick={() => onPageChange(currentPage + 1)}
            disabled={currentPage === totalPages}
            variant="default"
            size="sm"
          >
            <Icons.ChevronRight size={14} />
          </ActionIcon>
          <ActionIcon
            onClick={() => onPageChange(totalPages)}
            disabled={currentPage === totalPages}
            variant="default"
            size="sm"
          >
            <Icons.ChevronsRight size={14} />
          </ActionIcon>
        </Group>

        <Select
          value={String(pageSize)}
          onChange={(value) => value && onPageSizeChange(Number(value))}
          data={ITEMS_PER_PAGE_OPTIONS}
          size="xs"
          w={70}
        />
        <Text size="sm" c="dimmed">
          {t('models:recipeCreation.pagination.perPage')}
        </Text>
      </Group>
    </Group>
  );
};

// Main component
export function ModelConfigStep() {
  const { t, i18n } = useTranslation(['models', 'common']);
  const theme = useMantineTheme();
  const computedColorScheme = useComputedColorScheme();
  const isDark = computedColorScheme === 'dark';

  // Store
  const { formValues, setModel, setModelConfig } = useRecipeStore();

  // State
  const [searchQuery, setSearchQuery] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [modelToDelete, setModelToDelete] = useState<Model | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [labels, setLabels] = useState<UIModelLabel[]>(() => {
    // In edit mode, use existing model config labels if available
    if (formValues.modelConfig?.labels) {
      return formValues.modelConfig.labels.map((label) => ({
        areaThreshold: label.areaThreshold ?? 0,
        color: label.color,
        confidence: label.confidence || 0.75,
        enabled: true, // Always enable labels in recipe creation view
        heightThreshold: label.heightThreshold || 32,
        id: label.id,
        name: label.name,
        widthThreshold: label.widthThreshold || 32,
      }));
    }
    // Otherwise start with empty array and load based on model and task type
    return [];
  });
  const [opened, { open, close }] = useDisclosure(false);
  const [activeTab, setActiveTab] = useState<string | null>('models');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [uploadingFile, setUploadingFile] = useState<File | null>(null);

  // Data fetching
  const {
    data: models = [],
    isLoading,
    refetch,
  } = useModels() as { data: Model[]; isLoading: boolean; refetch: () => void };

  // Mutations
  const deleteModelMutation = useDeleteModel();
  const createModelMutation = useCreateModel();

  // Memoized values
  const filteredModels = useMemo(() => {
    let filtered = models;

    // Filter by task type first
    if (formValues.taskType) {
      filtered = filtered.filter((model: Model) => {
        // Match model kind with recipe task type
        // Map recipe task types to model kinds
        const taskTypeToKind: Record<string, string[]> = {
          trafficStatistics: ['intersection'],
          trainDetection: ['train'],
        };

        const validKinds = taskTypeToKind[formValues.taskType] || [formValues.taskType];

        // Check if model's kind matches any of the valid kinds for this task type
        return (
          validKinds.includes(model.kind || '') ||
          model.task === formValues.taskType ||
          model.type === formValues.taskType
        );
      });
    }

    // Then filter by search query
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter((model: Model) => model.name.toLowerCase().includes(query));
    }

    return filtered;
  }, [models, searchQuery, formValues.taskType]);

  const totalPages = Math.ceil(filteredModels.length / pageSize);

  const paginatedModels = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    const end = start + pageSize;
    return filteredModels.slice(start, end);
  }, [filteredModels, currentPage, pageSize]);

  // Load labels when model or task type changes
  const loadModelLabels = useCallback(
    async (modelId: string, taskType: string) => {
      console.log('=== Loading Model Labels ===');
      console.log('Model ID:', modelId);
      console.log('Task Type:', taskType);

      if (!modelId || !taskType) {
        console.log('Missing modelId or taskType, skipping label load');
        return;
      }

      try {
        // Find the model in our models list
        let selectedModel = models.find((m: Model) => m.id === modelId);
        console.log('Found model in list:', selectedModel);

        // If not found in current models, check if it's one of our new models
        if (!selectedModel) {
          // Create a temporary model object for mock config lookup
          selectedModel = {
            description: '',
            id: modelId,
            name: formValues.modelName || modelId,
            type: taskType,
          } as Model;
          console.log('Created temporary model object:', selectedModel);
        }

        // Use the actual model labels if available
        if (selectedModel && selectedModel.labels && selectedModel.labels.length > 0) {
          console.log('Using model labels from API:', selectedModel.labels);

          // Ensure labels have proper defaults
          // For recipe creation, we want labels to be enabled by default
          const apiLabels = selectedModel.labels.map((label, index) => ({
            ...label,
            // Always enable labels in recipe creation
            areaThreshold: label.areaThreshold ?? 0,

            confidence: label.confidence || 0.75,
            enabled: true,
            heightThreshold: label.heightThreshold || 32,
            id: label.id || `label_${index}`,
            widthThreshold: label.widthThreshold || 32,
          }));

          setLabels(apiLabels);

          const newModelConfig = {
            confidence: formValues.confidenceThreshold || 0.7,
            labels: apiLabels,
            modelId: modelId,
          };
          console.log('Setting model config in store:', newModelConfig);
          setModelConfig(newModelConfig);
        } else {
          // Only use fallback defaults if the model truly has no labels
          console.log('No labels found in model, using minimal defaults for task type:', taskType);
          const defaultLabels: UIModelLabel[] = [];

          // Only provide minimal defaults if absolutely no labels exist
          if (taskType === 'trainDetection' || taskType === 'train') {
            defaultLabels.push({
              areaThreshold: 0,
              color: '#FF6B6B',
              confidence: 0.75,
              enabled: true, // Enable by default in recipe creation
              heightThreshold: 32,
              id: 'default_1',
              name: 'object',
              widthThreshold: 32,
            });
          } else {
            defaultLabels.push({
              areaThreshold: 0,
              color: '#FF6B6B',
              confidence: 0.75,
              enabled: true, // Enable by default in recipe creation
              heightThreshold: 32,
              id: 'default_1',
              name: 'vehicle',
              widthThreshold: 32,
            });
          }

          setLabels(defaultLabels);
          setModelConfig({
            confidence: formValues.confidenceThreshold || 0.7,
            labels: defaultLabels,
            modelId: modelId,
          });
        }
      } catch (error) {
        console.error('Error loading model config:', error);
      }
    },
    [models, formValues.modelName, formValues.confidenceThreshold, setModelConfig]
  );

  // Effects - Load labels when component mounts or when model/task changes
  useEffect(() => {
    if (formValues.modelId && formValues.taskType) {
      loadModelLabels(formValues.modelId, formValues.taskType);
    }
  }, [formValues.modelId, formValues.taskType, loadModelLabels]);

  // Force reload labels when switching to labels tab in edit mode
  useEffect(() => {
    if (
      activeTab === 'labels' &&
      formValues.modelId &&
      formValues.taskType &&
      labels.length === 0
    ) {
      loadModelLabels(formValues.modelId, formValues.taskType);
    }
  }, [activeTab, formValues.modelId, formValues.taskType, labels.length, loadModelLabels]);

  // Reset page when search changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery]);

  // Handlers
  const handleSearch = useCallback(() => {
    setSearchQuery(searchInput);
  }, [searchInput]);

  const handleKeyPress = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'Enter') {
        handleSearch();
      }
    },
    [handleSearch]
  );

  const handleClearSearch = useCallback(() => {
    setSearchInput('');
    setSearchQuery('');
  }, []);

  const handleLabelUpdate = useCallback((labelId: string, updates: Partial<UIModelLabel>) => {
    setLabels((prev) =>
      prev.map((label) => (label.id === labelId ? { ...label, ...updates } : label))
    );
  }, []);

  const handleToggleEnabled = useCallback((labelId: string) => {
    setLabels((prev) =>
      prev.map((label) => (label.id === labelId ? { ...label, enabled: !label.enabled } : label))
    );
  }, []);

  const handleModelConfigured = useCallback(
    async (config: ModelConfig, fileName?: string) => {
      try {
        if (uploadingFile || fileName) {
          // Ensure all labels are enabled for newly uploaded models
          const enabledLabels = config.labels.map((label) => ({
            ...label,
            enabled: true,
          }));

          // Create new model
          const file = uploadingFile || new File([], fileName || 'model.zip');
          const newModel = await createModelMutation.mutateAsync({
            file,
            kind: config.kind || formValues.taskType || 'intersection',
            labels: enabledLabels,
            modelId: typeof config.id === 'number' ? config.id : undefined,
            name: config.name,
          });

          // Set the newly created model as selected
          setModel(newModel.id, newModel.name);

          // Load the labels with enabled state
          setLabels(enabledLabels);

          // Update model config in store with enabled labels
          setModelConfig({
            confidence: formValues.confidenceThreshold || 0.7,
            labels: enabledLabels,
            modelId: newModel.id,
          });

          // Switch to labels tab to show the configuration
          setActiveTab('labels');
        }

        close();
        refetch();
        setUploadingFile(null);
      } catch {
        // Error is handled by the mutation
      }
    },
    [
      close,
      refetch,
      uploadingFile,
      createModelMutation,
      setModel,
      formValues.taskType,
      setModelConfig,
      formValues.confidenceThreshold,
    ]
  );

  const handleModelSelect = useCallback(
    (model: Model) => {
      console.log('=== Model Selected ===');
      console.log('Model ID:', model.id);
      console.log('Model Name:', model.name);
      console.log('Model Type:', model.type);
      console.log('Current Task Type:', formValues.taskType);

      setModel(model.id, model.name);

      // Load model labels using the same logic as the effect
      if (formValues.taskType) {
        console.log('Loading model labels for task type:', formValues.taskType);
        loadModelLabels(model.id, formValues.taskType);
      }

      setActiveTab('labels');
    },
    [setModel, formValues.taskType, loadModelLabels]
  );

  const handlePageSizeChange = useCallback((newPageSize: number) => {
    setPageSize(newPageSize);
    setCurrentPage(1);
  }, []);

  const handleDeleteModel = useCallback((model: Model) => {
    setModelToDelete(model);
    setShowDeleteModal(true);
  }, []);

  const confirmDeleteModel = useCallback(async () => {
    if (!modelToDelete) return;

    try {
      await deleteModelMutation.mutateAsync(modelToDelete.id);
      refetch();

      // If the deleted model was selected, clear the selection
      if (formValues.modelId === modelToDelete.id) {
        setModel('', '');
        setActiveTab('models');
      }
    } catch {
      // Error is handled by the mutation
    } finally {
      setShowDeleteModal(false);
      setModelToDelete(null);
    }
  }, [deleteModelMutation, refetch, formValues.modelId, setModel, modelToDelete]);

  // Styles
  const styles = useMemo(
    () => ({
      createButtonOnly: {
        position: 'absolute' as const,
        right: '16px',
        top: '50%',
        transform: 'translateY(-50%)',
        zIndex: 10,
      },
      searchControls: {
        alignItems: 'center',
        display: 'flex',
        gap: '12px',
        minWidth: '320px',
        position: 'absolute' as const,
        right: '16px',
        top: '50%',
        transform: 'translateY(-50%)',
        zIndex: 10,
      },
      tabContent: {
        display: 'flex',
        flexDirection: 'column' as const,
        height: '100%',
      },
      tableContainer: {
        backgroundColor: isDark ? theme.colors.dark?.[8] : theme.white,
        height: '500px',
        overflow: 'hidden',
        padding: '24px',
      },
      tabsContainer: {
        backgroundColor: isDark ? theme.colors.dark?.[8] : theme.white,
        borderBottom: 'none !important',
        position: 'relative' as const,
      },
      tabsList: {
        alignItems: 'center',
        backgroundColor: 'transparent',
        borderBottom: 'none',
        display: 'flex',
        minHeight: '56px',
        padding: '0 360px 0 24px',
        position: 'relative' as const,
      },
    }),
    [isDark, theme]
  );

  return (
    <>
      <style>{`
        .model-config-step .mantine-Checkbox-input {
          cursor: pointer !important;
        }
        .model-config-step .mantine-Checkbox-label {
          cursor: pointer !important;
        }
        .model-config-step .mantine-Table-tr {
          cursor: pointer !important;
        }
        
        /* Custom tab styling */
        .model-config-step .mantine-Tabs-tab {
          padding: 12px 20px;
          border: none;
          border-bottom: 3px solid transparent;
          background: transparent;
          border-radius: 0;
          font-weight: 500;
          font-size: 14px;
          transition: all 0.2s ease;
          color: ${isDark ? theme.colors.gray?.[4] : theme.colors.gray?.[6]};
        }
        
        .model-config-step .mantine-Tabs-tab:hover {
          background: ${isDark ? theme.colors.dark?.[6] : theme.colors.gray?.[0]};
          color: ${isDark ? theme.colors.gray?.[2] : theme.colors.gray?.[8]};
        }
        
        .model-config-step .mantine-Tabs-tab[data-active] {
          background: transparent;
          border-bottom-color: ${theme.colors.blue?.[6]};
          color: ${theme.colors.blue?.[6]};
          font-weight: 600;
        }
        
        .model-config-step .mantine-Tabs-tab[data-disabled] {
          opacity: 0.4;
          pointer-events: none;
        }
        
        .model-config-step .mantine-Tabs-list {
          border-bottom: none !important;
          border: none !important;
        }
        
        .model-config-step .mantine-Tabs-root {
          border-bottom: none !important;
          border: none !important;
        }
        
        .model-config-step .mantine-Tabs-list::after,
        .model-config-step .mantine-Tabs-list::before {
          display: none !important;
        }
        
        .model-config-step [data-variant='default'] {
          --tabs-list-border-width: 0px !important;
        }
        
        .model-config-step * {
          --tabs-list-border-width: 0px !important;
          --tabs-list-border-size: 0 !important;
        }
      `}</style>

      <Stack gap={0} className="model-config-step">
        <Paper withBorder radius="md" style={{ overflow: 'hidden' }}>
          <Tabs
            value={activeTab}
            onChange={setActiveTab}
            variant="default"
            styles={{
              list: {
                ...styles.tabsList,
                '&::after': { display: 'none' },
                '&::before': { display: 'none' },
                border: 'none',
                borderBottom: 'none',
              },
              panel: {
                border: 'none',
                borderTop: 'none',
                padding: 0,
              },
              root: {
                '--tabs-list-border-size': '0',
                '--tabs-list-border-width': '0px',
                border: 'none',
                borderBottom: 'none',
              },
            }}
          >
            {/* Tabs Header with Search Controls */}
            <Box style={styles.tabsContainer}>
              <Tabs.List>
                <Tabs.Tab value="models" leftSection={<Icons.Brain size={16} />}>
                  {t('models:recipeCreation.selectModel')}
                </Tabs.Tab>

                <Tabs.Tab
                  value="labels"
                  leftSection={<Icons.Tag size={16} />}
                  disabled={!formValues.modelId}
                >
                  {t('models:recipeCreation.configureLabels')}
                </Tabs.Tab>
              </Tabs.List>

              {/* Search and Create Model Button */}
              {activeTab === 'models' ? (
                <div style={styles.searchControls} className="search-controls">
                  <TextInput
                    placeholder={t('models:recipeCreation.searchPlaceholder')}
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    onKeyPress={handleKeyPress}
                    leftSection={<Icons.Search size={16} />}
                    rightSection={
                      searchInput && (
                        <ActionIcon
                          size="sm"
                          variant="subtle"
                          onClick={handleClearSearch}
                          style={{ cursor: 'pointer' }}
                        >
                          <Icons.X size={14} />
                        </ActionIcon>
                      )
                    }
                    style={{ width: 240 }}
                    size="sm"
                    styles={{
                      input: {
                        '&:focus': {
                          borderColor: theme.colors.blue?.[6] || theme.colors.blue[5],
                        },
                        backgroundColor: isDark
                          ? theme.colors.dark?.[7] || theme.colors.gray[8]
                          : theme.white,
                        border: `1px solid ${isDark ? theme.colors.dark?.[4] || theme.colors.gray[6] : theme.colors.gray[3]}`,
                        paddingRight: searchInput ? '36px' : undefined,
                      },
                    }}
                  />
                  <Tooltip label={t('common:action.search')} withArrow>
                    <ActionIcon
                      size="lg"
                      variant="filled"
                      color="blue"
                      onClick={handleSearch}
                      disabled={!searchInput}
                    >
                      <Icons.Search size={18} />
                    </ActionIcon>
                  </Tooltip>
                  <Button
                    leftSection={<Icons.Plus size={16} />}
                    onClick={() => {
                      setUploadingFile(null);
                      open();
                    }}
                    size="sm"
                    styles={{
                      root: {
                        '&:hover': {
                          backgroundColor: theme.colors.blue?.[7] || '#1971c2',
                          boxShadow: theme.shadows.md,
                        },
                        backgroundColor: theme.colors.blue?.[6] || '#1c7ed6',
                        boxShadow: theme.shadows.sm,
                      },
                    }}
                  >
                    {t('models:recipeCreation.createModel')}
                  </Button>
                </div>
              ) : (
                <div style={styles.createButtonOnly} className="search-controls">
                  <Button
                    leftSection={<Icons.Plus size={16} />}
                    onClick={() => {
                      setUploadingFile(null);
                      open();
                    }}
                    size="sm"
                    styles={{
                      root: {
                        '&:hover': {
                          backgroundColor: theme.colors.blue?.[7] || '#1971c2',
                          boxShadow: theme.shadows.md,
                        },
                        backgroundColor: theme.colors.blue?.[6] || '#1c7ed6',
                        boxShadow: theme.shadows.sm,
                      },
                    }}
                  >
                    {t('models:recipeCreation.createModel')}
                  </Button>
                </div>
              )}
            </Box>

            {/* Models Panel */}
            <Tabs.Panel value="models" style={styles.tableContainer}>
              <div style={styles.tabContent}>
                {isLoading ? (
                  <Center py="xl">
                    <Loader size="sm" />
                  </Center>
                ) : filteredModels.length === 0 ? (
                  <Stack align="center" py="xl" gap="md">
                    <Icons.Brain size={48} color="gray" />
                    <Text c="dimmed" ta="center">
                      {searchQuery
                        ? t('models:recipeCreation.noModelsFound', { query: searchQuery })
                        : t('models:recipeCreation.noModelsAvailable')}
                    </Text>
                    {!searchQuery && (
                      <Button
                        leftSection={<Icons.Plus size={16} />}
                        onClick={() => {
                          setUploadingFile(null);
                          open();
                        }}
                      >
                        {t('models:recipeCreation.createModel')}
                      </Button>
                    )}
                  </Stack>
                ) : (
                  <div
                    style={{
                      backgroundColor: isDark ? theme.colors.dark?.[7] : theme.white,
                      border: `1px solid ${isDark ? theme.colors.dark?.[4] : theme.colors.gray?.[3]}`,
                      borderRadius: theme.radius.lg,
                      boxShadow: theme.shadows.sm,
                      overflow: 'hidden',
                    }}
                  >
                    {/* Table Container */}
                    <div
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        height: TABLE_HEIGHT,
                      }}
                    >
                      {/* Table wrapper with scroll */}
                      <div style={{ flex: 1, overflowX: 'hidden', overflowY: 'auto' }}>
                        <Table
                          striped={false}
                          highlightOnHover
                          verticalSpacing="md"
                          stickyHeader
                          styles={{
                            tr: {
                              '&:hover': {
                                backgroundColor: isDark
                                  ? theme.colors.dark?.[6]
                                  : theme.colors.gray?.[0],
                              },
                            },
                          }}
                        >
                          <Table.Thead
                            style={{
                              backgroundColor: isDark
                                ? theme.colors.dark?.[8]
                                : theme.colors.gray?.[0],
                              borderBottom: `1px solid ${isDark ? theme.colors.dark?.[4] : theme.colors.gray?.[3]}`,
                            }}
                          >
                            <Table.Tr>
                              <Table.Th
                                style={{
                                  backgroundColor: 'transparent',
                                  borderBottom: 'none',
                                  padding: '0.75rem 0.25rem 0.75rem 0.75rem',
                                  width: 50,
                                }}
                              ></Table.Th>
                              <Table.Th
                                style={{
                                  backgroundColor: 'transparent',
                                  borderBottom: 'none',
                                  padding: '0.75rem 0.5rem',
                                }}
                              >
                                <Text
                                  size="xs"
                                  fw={700}
                                  c={isDark ? theme.colors.gray[2] : theme.colors.gray[7]}
                                  style={{
                                    letterSpacing: '0.5px',
                                    textTransform: 'uppercase',
                                  }}
                                >
                                  {t('models:list.columns.name')}
                                </Text>
                              </Table.Th>
                              <Table.Th
                                style={{
                                  backgroundColor: 'transparent',
                                  borderBottom: 'none',
                                  padding: '0.75rem 0.5rem',
                                }}
                              >
                                <Text
                                  size="xs"
                                  fw={700}
                                  c={isDark ? theme.colors.gray[2] : theme.colors.gray[7]}
                                  style={{
                                    letterSpacing: '0.5px',
                                    textTransform: 'uppercase',
                                  }}
                                >
                                  {t('models:list.columns.type')}
                                </Text>
                              </Table.Th>
                              <Table.Th
                                style={{
                                  backgroundColor: 'transparent',
                                  borderBottom: 'none',
                                  padding: '0.75rem 0.5rem',
                                }}
                              >
                                <Text
                                  size="xs"
                                  fw={700}
                                  c={isDark ? theme.colors.gray[2] : theme.colors.gray[7]}
                                  style={{
                                    letterSpacing: '0.5px',
                                    textTransform: 'uppercase',
                                  }}
                                >
                                  {t('models:list.columns.created')}
                                </Text>
                              </Table.Th>
                              <Table.Th
                                style={{
                                  backgroundColor: 'transparent',
                                  borderBottom: 'none',
                                  padding: '0.75rem 0.5rem',
                                }}
                              >
                                <Text
                                  size="xs"
                                  fw={700}
                                  c={isDark ? theme.colors.gray[2] : theme.colors.gray[7]}
                                  style={{
                                    letterSpacing: '0.5px',
                                    textTransform: 'uppercase',
                                  }}
                                >
                                  {t('models:list.columns.updated')}
                                </Text>
                              </Table.Th>
                              <Table.Th
                                style={{
                                  backgroundColor: 'transparent',
                                  borderBottom: 'none',
                                  padding: '0.75rem 0.5rem',
                                }}
                              >
                                <Text
                                  size="xs"
                                  fw={700}
                                  c={isDark ? theme.colors.gray[2] : theme.colors.gray[7]}
                                  style={{
                                    letterSpacing: '0.5px',
                                    textTransform: 'uppercase',
                                  }}
                                >
                                  {t('models:list.columns.creator')}
                                </Text>
                              </Table.Th>
                              <Table.Th
                                style={{
                                  backgroundColor: 'transparent',
                                  borderBottom: 'none',
                                  padding: '0.75rem 0.5rem',
                                  width: 100,
                                }}
                              ></Table.Th>
                            </Table.Tr>
                          </Table.Thead>
                          <Table.Tbody>
                            {paginatedModels.map((model) => (
                              <ModelTableRow
                                key={model.id}
                                model={model}
                                isSelected={formValues.modelId === model.id}
                                onSelect={handleModelSelect}
                                onDelete={handleDeleteModel}
                                searchQuery={searchQuery}
                                theme={theme}
                                isDark={isDark}
                                i18nLanguage={i18n.language === 'zh-TW' ? 'zh-TW' : 'en-US'}
                              />
                            ))}
                          </Table.Tbody>
                        </Table>
                      </div>

                      {/* Pagination Footer */}
                      <div
                        style={{
                          backgroundColor: isDark ? theme.colors.dark?.[6] : theme.colors.gray?.[0],
                          borderTop: `1px solid ${isDark ? theme.colors.dark?.[4] : theme.colors.gray?.[3]}`,
                          padding: '16px 20px',
                        }}
                      >
                        <PaginationControls
                          currentPage={currentPage}
                          totalPages={totalPages}
                          pageSize={pageSize}
                          totalItems={filteredModels.length}
                          onPageChange={setCurrentPage}
                          onPageSizeChange={handlePageSizeChange}
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </Tabs.Panel>

            {/* Labels Panel */}
            <Tabs.Panel value="labels" style={styles.tableContainer}>
              <div style={styles.tabContent}>
                {formValues.modelId ? (
                  <Stack gap="md" style={{ height: '100%' }}>
                    <Group justify="space-between" style={{ flexShrink: 0 }}>
                      <div>
                        <Text fw={600} size="lg">
                          {t('models:recipeCreation.detectionLabels')}
                        </Text>
                        <Text size="sm" c="dimmed">
                          {t('models:recipeCreation.detectionLabelsDescription')}
                        </Text>
                      </div>
                    </Group>

                    <Box
                      style={{
                        display: 'flex',
                        flex: 1,
                        flexDirection: 'column',
                        minHeight: 0,
                        position: 'relative',
                      }}
                    >
                      {labels.length > 0 ? (
                        <ScrollArea style={{ flex: 1 }} offsetScrollbars>
                          <Stack gap="sm" pb="md">
                            {labels.map((label) => (
                              <LabelEditor
                                key={label.id}
                                label={label}
                                onUpdate={handleLabelUpdate}
                                onToggleEnabled={handleToggleEnabled}
                                showReorderControls={false}
                                readOnlyName={true}
                              />
                            ))}
                          </Stack>
                        </ScrollArea>
                      ) : (
                        <Center style={{ height: '100%' }}>
                          <Stack align="center" gap="md">
                            <Loader size="lg" />
                            <Text c="dimmed" size="sm">
                              {t('models:recipeCreation.loadingLabels')}
                            </Text>
                          </Stack>
                        </Center>
                      )}
                    </Box>
                  </Stack>
                ) : (
                  <Center style={{ height: '100%' }}>
                    <Alert variant="light" color="yellow" icon={<Icons.AlertCircle size={16} />}>
                      {t('models:recipeCreation.selectModelFirst')}
                    </Alert>
                  </Center>
                )}
              </div>
            </Tabs.Panel>
          </Tabs>
        </Paper>
      </Stack>

      {/* Model Upload Dialog */}
      <ModelUploadDialog
        opened={opened}
        onClose={() => {
          close();
          setUploadingFile(null);
        }}
        onModelConfigured={handleModelConfigured}
        title={t('models:recipeCreation.createConfigureModel')}
        initialFile={uploadingFile}
      />

      {/* Delete Confirmation Dialog */}
      <ConfirmationDialog
        opened={showDeleteModal}
        onClose={() => {
          setShowDeleteModal(false);
          setModelToDelete(null);
        }}
        onConfirm={confirmDeleteModel}
        title={t('models:delete.title')}
        message={modelToDelete ? t('models:delete.message', { name: modelToDelete.name }) : ''}
        confirmText={t('models:details.delete.confirm')}
        cancelText={t('models:details.delete.cancel')}
        confirmColor="red"
        loading={deleteModelMutation.isPending}
      />
    </>
  );
}
