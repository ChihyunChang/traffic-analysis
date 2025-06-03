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

import { confirmDelete } from '@/lib/confirmation';
import { getRegionColor } from '@/lib/theme-utils';
import { highlightSearchTerm } from '@/lib/utils';

import { useDeleteModel, useModels } from '../../../lib/queries/model';
import type { Model } from '../../../lib/store/model-store';
import { useRecipeStore } from '../../../lib/store/recipe-store';
import type { ModelConfig, ModelLabel } from '../../../types/model';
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
  onEdit: (model: Model) => void;
  onDelete: (model: Model) => void;
  searchQuery: string;
  theme: MantineTheme;
  isDark: boolean;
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
  ({ model, isSelected, onSelect, onEdit, onDelete, searchQuery, theme, isDark }) => {
    const { t } = useTranslation(['models', 'common']);

    const handleRowClick = useCallback(() => {
      onSelect(model);
    }, [model, onSelect]);

    const handleCheckboxClick = useCallback((e: React.MouseEvent) => {
      e.stopPropagation();
    }, []);

    const handleEdit = useCallback(
      (e: React.MouseEvent) => {
        e.stopPropagation();
        onEdit(model);
      },
      [model, onEdit]
    );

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
          <Group gap="xs">
            <Icons.Brain size={16} />
            <Text fw={500}>
              {searchQuery
                ? highlightSearchTerm(model.name, searchQuery, { isDark, theme })
                : model.name}
            </Text>
          </Group>
        </Table.Td>
        <Table.Td
          style={{
            borderBottom: `1px solid ${isDark ? theme.colors.dark?.[5] || theme.colors.gray[6] : theme.colors.gray[2]}`,
            padding: '0.75rem 0.5rem',
            verticalAlign: 'middle',
          }}
        >
          {model.type}
        </Table.Td>
        <Table.Td
          style={{
            borderBottom: `1px solid ${isDark ? theme.colors.dark?.[5] || theme.colors.gray[6] : theme.colors.gray[2]}`,
            padding: '0.75rem 0.5rem',
            verticalAlign: 'middle',
          }}
        >
          {(model.size / (1024 * 1024)).toFixed(1)} {t('common:units.mb')}
        </Table.Td>
        <Table.Td
          style={{
            borderBottom: `1px solid ${isDark ? theme.colors.dark?.[5] || theme.colors.gray[6] : theme.colors.gray[2]}`,
            padding: '0.75rem 0.5rem',
            verticalAlign: 'middle',
          }}
        >
          <Badge size="sm" color={model.status === 'active' ? 'green' : 'yellow'} variant="dot">
            {t(`models:status.${model.status}`)}
          </Badge>
        </Table.Td>
        <Table.Td
          style={{
            borderBottom: `1px solid ${isDark ? theme.colors.dark?.[5] || theme.colors.gray[6] : theme.colors.gray[2]}`,
            padding: '0.75rem 0.5rem',
            verticalAlign: 'middle',
          }}
        >
          <Text size="sm" c="dimmed">
            {model.createdAt ? new Date(model.createdAt).toLocaleDateString() : ''}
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
            <Tooltip label={t('common:action.edit')} withArrow>
              <ActionIcon size="sm" variant="subtle" color="blue" onClick={handleEdit}>
                <Icons.Edit size={16} />
              </ActionIcon>
            </Tooltip>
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

// Utility functions  
const generateMockLabels = (theme: MantineTheme, t: (key: string) => string): ModelLabel[] => [
  {
    color: getRegionColor(theme, 0),
    confidence: 0.7,
    enabled: true,
    height_threshold: 32,
    id: '1',
    name: t('models:labels.person'),
    width_threshold: 32,
  },
  {
    color: getRegionColor(theme, 1),
    confidence: 0.75,
    enabled: true,
    height_threshold: 32,
    id: '2',
    name: t('models:labels.vehicle'),
    width_threshold: 32,
  },
  {
    color: getRegionColor(theme, 2),
    confidence: 0.8,
    enabled: true,
    height_threshold: 32,
    id: '3',
    name: t('models:labels.truck'),
    width_threshold: 32,
  },
  {
    color: getRegionColor(theme, 3),
    confidence: 0.65,
    enabled: false,
    height_threshold: 32,
    id: '4',
    name: t('models:labels.motorcycle'),
    width_threshold: 32,
  },
  {
    color: getRegionColor(theme, 4),
    confidence: 0.6,
    enabled: true,
    height_threshold: 32,
    id: '5',
    name: t('models:labels.bicycle'),
    width_threshold: 32,
  },
];

// Main component
export function ModelConfigStep() {
  const { t } = useTranslation(['models', 'common']);
  const theme = useMantineTheme();
  const computedColorScheme = useComputedColorScheme();
  const isDark = computedColorScheme === 'dark';

  // Store
  const { formValues, setModel, setModelConfig } = useRecipeStore();

  // State
  const [searchQuery, setSearchQuery] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [labels, setLabels] = useState<ModelLabel[]>(
    () => formValues.modelConfig?.labels || generateMockLabels(theme, t)
  );
  const [opened, { open, close }] = useDisclosure(false);
  const [activeTab, setActiveTab] = useState<string | null>('models');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [editModelOpened, { open: openEditModel, close: closeEditModel }] = useDisclosure(false);
  const [editingModel, setEditingModel] = useState<Model | null>(null);

  // Data fetching
  const { data: models = [], isLoading, refetch } = useModels();

  // Mutations
  const deleteModelMutation = useDeleteModel();

  // Memoized values
  const filteredModels = useMemo(() => {
    if (!searchQuery) return models;
    const query = searchQuery.toLowerCase();
    return models.filter((model) => model.name.toLowerCase().includes(query));
  }, [models, searchQuery]);

  const totalPages = Math.ceil(filteredModels.length / pageSize);

  const paginatedModels = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    const end = start + pageSize;
    return filteredModels.slice(start, end);
  }, [filteredModels, currentPage, pageSize]);

  // Effects
  useEffect(() => {
    if (formValues.modelId) {
      setModelConfig({
        confidence: 0.7,
        labels: labels,
        modelId: formValues.modelId,
      });
    }
  }, [formValues.modelId, labels, setModelConfig]);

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

  const handleLabelUpdate = useCallback((labelId: string, updates: Partial<ModelLabel>) => {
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
    (config: ModelConfig) => {
      if (config.labels) {
        setLabels(config.labels);
      }
      close();
      refetch();
    },
    [close, refetch]
  );

  const handleModelSelect = useCallback(
    (model: Model) => {
      setModel(model.id, model.name);
      setActiveTab('labels');
    },
    [setModel]
  );

  const handlePageSizeChange = useCallback((newPageSize: number) => {
    setPageSize(newPageSize);
    setCurrentPage(1);
  }, []);

  const handleEditModel = useCallback(
    (model: Model) => {
      setEditingModel(model);
      openEditModel();
    },
    [openEditModel]
  );

  const handleDeleteModel = useCallback(
    (model: Model) => {
      confirmDelete(model.name, t('models:delete.itemType'), async () => {
        try {
          await deleteModelMutation.mutateAsync(model.id);
          refetch();

          // If the deleted model was selected, clear the selection
          if (formValues.modelId === model.id) {
            setModel('', '');
            setActiveTab('models');
          }
        } catch {
          // Error is handled by the mutation
        }
      });
    },
    [deleteModelMutation, refetch, formValues.modelId, setModel, t]
  );

  const handleModelEdited = useCallback(
    (config: ModelConfig) => {
      console.log('Model updated:', config);
      closeEditModel();
      setEditingModel(null);
      refetch();
    },
    [closeEditModel, refetch]
  );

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
              }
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
                    onClick={open}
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
                    onClick={open}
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
                      <Button leftSection={<Icons.Plus size={16} />} onClick={open}>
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
                                  {t('models:recipeCreation.tableHeaders.modelName')}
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
                                  {t('models:recipeCreation.tableHeaders.type')}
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
                                  {t('models:recipeCreation.tableHeaders.size')}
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
                                  {t('models:recipeCreation.tableHeaders.status')}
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
                                  {t('models:recipeCreation.tableHeaders.created')}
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
                                onEdit={handleEditModel}
                                onDelete={handleDeleteModel}
                                searchQuery={searchQuery}
                                theme={theme}
                                isDark={isDark}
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
                    <Group justify="space-between" mb="md">
                      <div>
                        <Text fw={600} size="lg">
                          {t('models:recipeCreation.detectionLabels')}
                        </Text>
                        <Text size="sm" c="dimmed">
                          {t('models:recipeCreation.detectionLabelsDescription')}
                        </Text>
                      </div>
                    </Group>

                    <ScrollArea h={TABLE_HEIGHT} offsetScrollbars>
                      <Stack gap="sm">
                        {labels.map((label, index) => (
                          <LabelEditor
                            key={label.id}
                            label={label}
                            index={index}
                            onUpdate={handleLabelUpdate}
                            onToggleEnabled={handleToggleEnabled}
                            showReorderControls={false}
                          />
                        ))}
                      </Stack>
                    </ScrollArea>

                    {labels.length === 0 && (
                      <Alert variant="light" color="blue" icon={<Icons.AlertCircle size={16} />}>
                        {t('models:recipeCreation.noLabelsConfigured')}
                      </Alert>
                    )}
                  </Stack>
                ) : (
                  <Alert variant="light" color="yellow" icon={<Icons.AlertCircle size={16} />}>
                    {t('models:recipeCreation.selectModelFirst')}
                  </Alert>
                )}
              </div>
            </Tabs.Panel>
          </Tabs>
        </Paper>
      </Stack>

      {/* Model Upload Dialog */}
      <ModelUploadDialog
        opened={opened}
        onClose={close}
        onModelConfigured={handleModelConfigured}
        title={t('models:recipeCreation.createConfigureModel')}
      />

      {/* Edit Model Dialog */}
      {editingModel && (
        <ModelUploadDialog
          opened={editModelOpened}
          onClose={() => {
            closeEditModel();
            setEditingModel(null);
          }}
          title={t('models:actions.editTitle')}
          isEditMode={true}
          initialConfig={{
            description: editingModel.description || '',
            id: 1,
            labels: [
              {
                color: '#FF6B6B',
                confidence: 0.7,
                enabled: true,
                height_threshold: 32,
                id: '1',
                name: 'Vehicle',
                width_threshold: 32,
              },
            ],
            name: editingModel.name,
            task: editingModel.type,
          }}
          onModelConfigured={handleModelEdited}
        />
      )}
    </>
  );
}
