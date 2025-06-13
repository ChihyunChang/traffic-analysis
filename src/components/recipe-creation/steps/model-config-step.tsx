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
  NumberInput,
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
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { ConfirmationDialog } from '@/components/ui';
import { getBaseTaskType, MODEL_TASK_TYPES } from '@/lib/constants/task-types';
import { formatRelativeTime, formatTableTimestamp } from '@/lib/display-utils';
import { highlightSearchTerm } from '@/lib/utils';

import { useLicenses } from '../../../lib/queries/license';
import { useCreateModel, useDeleteModel, useModelLabels, useModels } from '../../../lib/queries/model';
import type { Model } from '../../../lib/store/model-store';
import { useRecipeStore } from '../../../lib/store/recipe-store';
import { ModelKind } from '../../../lib/validator/model';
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
          <Box>
            <Text fw={500} size="sm">
              {searchQuery
                ? highlightSearchTerm(model.name, searchQuery, { isDark, theme })
                : model.name}
            </Text>
            {model.id && (
              <Text size="xs" c="dimmed" mt={2}>
                ID: {searchQuery 
                  ? highlightSearchTerm(model.id, searchQuery, { isDark, theme })
                  : model.id}
              </Text>
            )}
          </Box>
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
                model.model_kind === ModelKind.TrafficStatistics
                  ? 'blue'
                  : model.model_kind === ModelKind.TrainDetection
                    ? 'green'
                    : 'gray'
              }
              variant="light"
              size="md"
            >
              {model.model_kind === ModelKind.TrafficStatistics
                ? t('common:taskType.trafficStatistics')
                : model.model_kind === ModelKind.TrainDetection
                  ? t('common:taskType.trainDetection')
                  : 'Unknown'}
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
  const { formValues, setModel, setModelConfig, setFrameFrequency, setDetectionPoint } = useRecipeStore();

  // State
  const [searchQuery, setSearchQuery] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [modelToDelete, setModelToDelete] = useState<Model | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [labels, setLabels] = useState<UIModelLabel[]>([]);
  const [opened, { open, close }] = useDisclosure(false);
  const [activeTab, setActiveTab] = useState<string | null>('models');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [uploadingFile, setUploadingFile] = useState<File | null>(null);
  
  // Track if we've already initialized labels from recipe to prevent loops
  const labelsInitializedRef = useRef(false);
  // Track the last modelConfig we synced to avoid unnecessary updates
  const lastSyncedModelConfigRef = useRef<string | null>(null);

  // Data fetching
  const modelsQuery = useModels();
  const models = modelsQuery.data || [];
  const isLoading = modelsQuery.isLoading;
  const refetch = modelsQuery.refetch;
  
  // Fetch licenses
  const { data: licensesData } = useLicenses();
  
  
  // Force refetch when component mounts
  useEffect(() => {
    refetch();
  }, []);

  // Fetch model labels using the real API
  // Extract base task type using our helper function
  const baseTaskType = formValues.taskType ? getBaseTaskType(formValues.taskType) : undefined;
  const baseTaskTypeString = baseTaskType === MODEL_TASK_TYPES.TRAFFIC_STATISTICS ? 'trafficStatistics' : 
                            baseTaskType === MODEL_TASK_TYPES.TRAIN_DETECTION ? 'trainDetection' : 
                            undefined;
  const {
    data: apiLabels,
    isLoading: isLoadingLabels,
    error: labelsError,
  } = useModelLabels(formValues.modelId, baseTaskTypeString as "trafficStatistics" | "trainDetection" | undefined);


  // Mutations
  const deleteModelMutation = useDeleteModel();
  const createModelMutation = useCreateModel();

  // Memoized values
  const filteredModels = useMemo(() => {
    let filtered = models;


    // Filter by task type first
    if (formValues.taskType) {
      // Extract the prefix from recipe_kind (e.g., "traffic_statistics" from "traffic_statistics_straight_road")
      const recipeKindPrefix = formValues.taskType.split('_').slice(0, 2).join('_');
      
      filtered = filtered.filter((model: Model) => {
        // Get the raw model_kind from the model
        const modelKind = model.model_kind;
        
        // Check model compatibility based on recipe_kind prefix matching
        let matches = false;
        
        if (recipeKindPrefix === 'traffic_statistics') {
          // For traffic statistics recipes, match models with:
          // - model_kind = 'traffic_statistics'
          // - model_kind = null (defaults to traffic_statistics)
          matches = modelKind === ModelKind.TrafficStatistics || 
                    modelKind === null || 
                    modelKind === undefined;
        } else if (recipeKindPrefix === 'train_detection') {
          // For train detection recipes, match models with:
          // - model_kind = 'train_detection'
          matches = modelKind === ModelKind.TrainDetection;
        }
        
        
        return matches;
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



  // Reset page when search changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery]);

  // Reset labels when model changes
  useEffect(() => {
    // Clear labels when model changes to force a fresh load
    setLabels([]);
    // Reset the initialization flag when model changes
    labelsInitializedRef.current = false;
    // Clear the last synced config
    lastSyncedModelConfigRef.current = null;
  }, [formValues.modelId]);

  // Sync labels with API data
  useEffect(() => {
    // If no model is selected, clear labels
    if (!formValues.modelId) {
      setLabels([]);
      labelsInitializedRef.current = false;
      lastSyncedModelConfigRef.current = null;
      return;
    }
    
    // Don't do anything while loading or if apiLabels hasn't been fetched yet
    if (isLoadingLabels || apiLabels === undefined) {
      return;
    }
    
    // Skip re-initialization if labels have already been initialized
    // This prevents labels from disappearing when toggled off during editing
    if (labelsInitializedRef.current && labels.length > 0) {
      return;
    }
    
    // Check if we have existing model config with labels (from editing a recipe)
    const hasRecipeLabels = formValues.modelConfig?.labels && 
                           formValues.modelConfig.labels.length > 0 && 
                           formValues.modelId === formValues.modelConfig.modelId;
    
    // If API returned no data or empty array
    if (!apiLabels || !Array.isArray(apiLabels) || apiLabels.length === 0) {
      // No labels returned from API
      
      // IMPORTANT: If we're editing a recipe and have existing labels, keep them as fallback
      if (hasRecipeLabels && formValues.modelConfig) {
        // Use the recipe's saved labels as they are (they're already in the correct format)
        setLabels(formValues.modelConfig.labels);
        labelsInitializedRef.current = true;
      } else {
        // Only clear labels if we have no recipe labels to fall back on
        setLabels([]);
      }
      return;
    }
    
    // API returned labels - proceed with normal logic
    if (hasRecipeLabels && formValues.modelConfig) {
      // Create a set of recipe label names for easy lookup (case-insensitive)
      // Note: Recipe labels from API are only the enabled ones
      const recipeEnabledLabelNames = new Set(
        formValues.modelConfig.labels.map(label => label.name.toLowerCase())
      );
      
      // Map the API labels and set enabled state based on recipe config
      const labelsWithRecipeState = apiLabels.map((apiLabel) => {
        // Check if this label exists in the recipe's enabled labels
        const isEnabledInRecipe = recipeEnabledLabelNames.has(apiLabel.name.toLowerCase());
        
        // Find the matching recipe label for additional properties
        const recipeLabelMatch = formValues.modelConfig?.labels.find(
          label => label.name.toLowerCase() === apiLabel.name.toLowerCase()
        );
        
        return {
          ...apiLabel,
          

areaThreshold: recipeLabelMatch?.areaThreshold || apiLabel.areaThreshold, 
          
          

color: recipeLabelMatch?.color || apiLabel.color,
          // Only true if label is in recipe's label list
// Preserve confidence and color from recipe if available
confidence: recipeLabelMatch?.confidence || apiLabel.confidence,
          
          enabled: isEnabledInRecipe,
          
heightThreshold: recipeLabelMatch?.heightThreshold || apiLabel.heightThreshold,
          // Preserve threshold values from recipe if available
widthThreshold: recipeLabelMatch?.widthThreshold || apiLabel.widthThreshold,
        };
      });
      
      setLabels(labelsWithRecipeState);
      labelsInitializedRef.current = true;
      return;
    }
    
    // For new recipes, enable all labels by default
    const labelsWithDefaultState = apiLabels.map((label) => ({
      ...label,
      enabled: true, // Enable all by default for new recipes
    }));
    
    setLabels(labelsWithDefaultState);
    labelsInitializedRef.current = true;
  }, [apiLabels, formValues.modelId, formValues.modelConfig, isLoadingLabels, labels.length]); // Dependencies
  
  // Update model config when labels change (but avoid circular updates)
  useEffect(() => {
    if (labels.length > 0 && formValues.modelId) {
      // Filter out disabled labels - they shouldn't be sent to the API
      const enabledLabels = labels.filter(label => label.enabled);
      
      const newConfig = {
        confidence: formValues.confidenceThreshold || 0.7,
        labels: enabledLabels,
        modelId: formValues.modelId,
      };
      
      // Convert to JSON for comparison
      const newConfigJson = JSON.stringify(newConfig);
      const currentConfigJson = JSON.stringify(formValues.modelConfig);
      
      // Only update if the config has actually changed and we haven't just synced this exact config
      if (newConfigJson !== currentConfigJson && newConfigJson !== lastSyncedModelConfigRef.current) {
        lastSyncedModelConfigRef.current = newConfigJson;
        setModelConfig(newConfig);
      }
    }
  }, [labels, formValues.modelId, formValues.confidenceThreshold, formValues.modelConfig, setModelConfig]);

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
    async (config: ModelConfig, file?: File) => {
      try {
        if (file) {
          // Ensure all labels are enabled for newly uploaded models
          const enabledLabels = config.labels.map((label) => ({
            ...label,
            enabled: true,
          }));

          // Use the file passed from the upload dialog
          // Determine model kind based on base task type - use enum values
          const modelKind = config.kind || (baseTaskType === MODEL_TASK_TYPES.TRAFFIC_STATISTICS ? ModelKind.TrafficStatistics : 
                                           baseTaskType === MODEL_TASK_TYPES.TRAIN_DETECTION ? ModelKind.TrainDetection : ModelKind.TrafficStatistics);
          
          // Get the default license or first available license
          const licenses = licensesData?.results || [];
          const defaultLicense = licenses.find((l: any) => l.is_default) || licenses[0];
          
          if (!defaultLicense) {
            throw new Error('No licenses available. Please upload a license first.');
          }
          
          const newModel = await createModelMutation.mutateAsync({
            file,
            kind: modelKind,
            labels: enabledLabels,
            licenses_id: defaultLicense.id.toString(),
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
      baseTaskType,
      setModelConfig,
      formValues.confidenceThreshold,
      licensesData,
    ]
  );

  const handleModelSelect = useCallback(
    (model: Model) => {
      // Use the model ID directly (no prefix manipulation needed)
      setModel(model.id, model.name);

      // Task type is already set in the form with combined value

      setActiveTab('labels');
    },
    [setModel, formValues.taskType]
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
                
                <Tabs.Tab
                  value="advanced"
                  leftSection={<Icons.Settings size={16} />}
                  disabled={!formValues.modelId}
                >
                  {t('models:recipeCreation.advancedSettings', 'Advanced Settings')}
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
                            {paginatedModels.map((model: Model) => (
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
                      {isLoadingLabels ? (
                        <Center style={{ height: '100%' }}>
                          <Stack align="center" gap="md">
                            <Loader size="lg" />
                            <Text c="dimmed" size="sm">
                              {t('models:recipeCreation.loadingLabels')}
                            </Text>
                          </Stack>
                        </Center>
                      ) : labelsError ? (
                        <Center style={{ height: '100%' }}>
                          <Alert variant="light" color="red" icon={<Icons.AlertCircle size={16} />}>
                            {t('models:recipeCreation.errorLoadingLabels')}
                          </Alert>
                        </Center>
                      ) : labels.length > 0 ? (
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
                                readOnlyColor={false}
                                taskType={formValues.taskType}
                              />
                            ))}
                          </Stack>
                        </ScrollArea>
                      ) : (
                        <Center style={{ height: '100%' }}>
                          <Stack align="center" gap="md">
                            <Icons.AlertCircle size={48} color="gray" />
                            <Text c="dimmed" size="sm">
                              {/* Show different message based on whether we're editing with fallback labels */}
                              {formValues.modelConfig?.labels && formValues.modelConfig.labels.length > 0 && 
                               formValues.modelId === formValues.modelConfig.modelId
                                ? t('models:recipeCreation.labelsFromRecipe')
                                : t('models:recipeCreation.noLabelsAvailable')}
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
            
            {/* Advanced Settings Panel */}
            <Tabs.Panel value="advanced" style={styles.tableContainer}>
              <div style={styles.tabContent}>
                {formValues.modelId ? (
                  <Stack gap="md" style={{ height: '100%' }}>
                    <Group justify="space-between" style={{ flexShrink: 0 }}>
                      <div>
                        <Text fw={600} size="lg">
                          {t('models:recipeCreation.advancedSettings', 'Advanced Settings')}
                        </Text>
                        <Text size="sm" c="dimmed">
                          {t('models:recipeCreation.advancedSettingsDescription', 'Configure advanced detection parameters')}
                        </Text>
                      </div>
                    </Group>
                    
                    <ScrollArea style={{ flex: 1 }} offsetScrollbars>
                      <Stack gap="lg" pb="md">
                        {/* Frame Frequency Setting */}
                        <Paper p="md" withBorder radius="md">
                          <Stack gap="sm">
                            <Group justify="space-between" align="flex-start">
                              <div style={{ flex: 1 }}>
                                <Text fw={500} size="sm">
                                  {t('models:recipeCreation.frameFrequency')}
                                </Text>
                                <Text size="xs" c="dimmed" mt={4}>
                                  {t('models:recipeCreation.frameFrequencyDescription')}
                                </Text>
                              </div>
                            </Group>
                            <NumberInput
                              value={formValues.frameFrequency || (baseTaskType === MODEL_TASK_TYPES.TRAFFIC_STATISTICS ? 2 : 5)}
                              onChange={(value) => setFrameFrequency(typeof value === 'number' ? value : undefined)}
                              min={1}
                              max={60}
                              step={1}
                              suffix={` ${t('models:recipeCreation.frameStepUnit')}`}
                              placeholder={baseTaskType === MODEL_TASK_TYPES.TRAFFIC_STATISTICS ? '2' : '5'}
                              style={{ maxWidth: 200 }}
                              size="sm"
                            />
                          </Stack>
                        </Paper>
                        
                        {/* Detection Point Setting */}
                        <Paper p="md" withBorder radius="md">
                          <Stack gap="sm">
                            <Group justify="space-between" align="flex-start">
                              <div style={{ flex: 1 }}>
                                <Group gap="xs" align="center">
                                  <Text fw={500} size="sm">
                                    {t('recipes:region.detectionPoint')}
                                  </Text>
                                  <Tooltip
                                    label={t('recipes:region.detectionPointInfoTooltip')}
                                    position="top"
                                    multiline
                                    w={300}
                                  >
                                    <ActionIcon variant="subtle" size="xs" color="dimmed">
                                      <Icons.InfoCircle size={14} />
                                    </ActionIcon>
                                  </Tooltip>
                                </Group>
                                <Text size="xs" c="dimmed" mt={4}>
                                  {t('recipes:region.detectionPointDescription')}
                                </Text>
                              </div>
                            </Group>
                            <Select
                              value={
                                formValues.detectionPoint ||
                                (formValues.taskType?.startsWith('trafficStatistics')
                                  ? 'bottom-center'
                                  : 'center')
                              }
                              onChange={(value) =>
                                setDetectionPoint(
                                  value as 'center' | 'bottom-center' | 'any-corner' | undefined
                                )
                              }
                              data={[
                                {
                                  disabled: false,
                                  label: t('recipes:region.detectionPointCenter'),
                                  value: 'center',
                                },
                                {
                                  disabled: false,
                                  label: t('recipes:region.detectionPointBottomCenter'),
                                  value: 'bottom-center',
                                },
                                {
                                  disabled: false,
                                  label: t('recipes:region.detectionPointAnyCorner'),
                                  value: 'any-corner',
                                },
                              ]}
                              size="sm"
                              style={{ maxWidth: 300 }}
                              renderOption={({ option }) => (
                                <Tooltip
                                  label={
                                    option.value === 'center'
                                      ? t('recipes:region.detectionPointCenterTooltip')
                                      : option.value === 'bottom-center'
                                        ? t('recipes:region.detectionPointBottomCenterTooltip')
                                        : t('recipes:region.detectionPointAnyCornerTooltip')
                                  }
                                  position="left"
                                  multiline
                                  w={350}
                                  withinPortal
                                  zIndex={9999}
                                >
                                  <div style={{ width: '100%' }}>{option.label}</div>
                                </Tooltip>
                              )}
                            />
                          </Stack>
                        </Paper>
                      </Stack>
                    </ScrollArea>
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
