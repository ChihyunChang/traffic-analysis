import { ActionIcon, Badge, Box, Menu, Text, Tooltip } from '@mantine/core';
import { useTranslation } from 'react-i18next';

import { Icons } from '../../components/icons';
import type { ServerDataTableColumn } from '../../components/ui/server-paginated-data-table';
import { ServerPaginatedDataTable } from '../../components/ui/server-paginated-data-table';
import { getTaskTypeColor, MODEL_TASK_TYPES } from '../../lib/constants/task-types';
import { formatRelativeTime, formatTableTimestamp } from '../../lib/display-utils';
import { Can, useRBAC } from '../../lib/rbac';
import type { Model } from '../../lib/store/model-store';
import { highlightSearchTerm } from '../../lib/utils';
import { ModelKind } from '../../lib/validator/model';
import type { PaginatedResponse } from '../../types/pagination';

interface ModelTablePaginatedProps {
  data: PaginatedResponse<Model>;
  isLoading: boolean;
  onDelete?: (id: string) => void;
  onEdit?: (model: Model) => void;
  height?: number;
  currentPage: number;
  pageSize: number;
  searchTerm: string;
  ordering?: string;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  onSearchChange: (term: string) => void;
  onSearchClear: () => void;
  onSortingChange?: (field: string, direction?: 'asc' | 'desc') => void;
  filters?: React.ReactNode;
}

export function ModelsTablePaginated({ 
  data, 
  isLoading, 
  onDelete, 
  onEdit, 
  height = 700,
  currentPage,
  pageSize,
  searchTerm,
  ordering,
  onPageChange,
  onPageSizeChange,
  onSearchChange,
  onSearchClear,
  onSortingChange,
  filters,
}: ModelTablePaginatedProps) {
  const { t, i18n } = useTranslation(['models', 'common']);
  const { permissions } = useRBAC();

  // Get task type color and label (supports both kind and legacy task values)
  const getTaskTypeInfo = (type: string) => {
    // Map API values to our constants
    let normalizedType = type;
    if (type === 'intersection' || type === 'trafficStatistics') {
      normalizedType = MODEL_TASK_TYPES.TRAFFIC_STATISTICS;
    } else if (type === 'train' || type === 'trainDetection') {
      normalizedType = MODEL_TASK_TYPES.TRAIN_DETECTION;
    }

    // Get translation based on normalized type
    let label = type; // fallback to raw type
    if (normalizedType === MODEL_TASK_TYPES.TRAFFIC_STATISTICS) {
      label = t('models:taskType.trafficStatistics');
    } else if (normalizedType === MODEL_TASK_TYPES.TRAIN_DETECTION) {
      label = t('models:taskType.trainDetection');
    }

    return {
      color: getTaskTypeColor(normalizedType),
      label,
    };
  };

  const columns: ServerDataTableColumn<Model>[] = [
    {
      key: 'name',
      label: t('models:list.columns.name'),
      render: (model, searchTerm) => {
        const modelName = model.name || model.modelName || 'Model';
        const modelId = model.id;
        
        if (searchTerm) {
          return (
            <Box>
              <Text fw={500} size="sm">
                {highlightSearchTerm(modelName, searchTerm)}
              </Text>
              {modelId && (
                <Text size="xs" c="dimmed" mt={2}>
                  ID: {highlightSearchTerm(modelId, searchTerm)}
                </Text>
              )}
            </Box>
          );
        }
        return (
          <Box>
            <Text fw={500} size="sm">
              {modelName}
            </Text>
            {modelId && (
              <Text size="xs" c="dimmed" mt={2}>
                ID: {modelId}
              </Text>
            )}
          </Box>
        );
      },
      sortable: true,
    },
    {
      key: 'type',
      label: t('models:list.columns.type'),
      render: (model) => {
        // Map model_kind to display type
        let displayType = 'unknown';
        if (model.model_kind === ModelKind.TrafficStatistics) {
          displayType = 'trafficStatistics';
        } else if (model.model_kind === ModelKind.TrainDetection) {
          displayType = 'trainDetection';
        }
        
        const typeInfo = getTaskTypeInfo(displayType);
        return (
          <Badge variant="light" color={typeInfo.color} size="md">
            {typeInfo.label}
          </Badge>
        );
      },
      sortable: false,
      width: 180,
    },
    {
      key: 'labelCount',
      label: t('models:list.columns.labels'),
      render: (model) => (
        <Text size="sm">
          {model.labels?.length || 0} {t('models:list.labels')}
        </Text>
      ),
      sortable: false,
      width: 120,
    },
    {
      key: 'creator',
      label: t('models:list.columns.creator'),
      render: (model) => <Text size="sm">{model.creator || '—'}</Text>,
      sortable: false,
      width: 150,
    },
    {
      key: 'created',
      label: t('models:list.columns.created'),
      render: (model) => {
        if (!model.createdAt && !model.uploadedAt) {
          return <Text size="sm">—</Text>;
        }
        const date = model.createdAt || model.uploadedAt;
        return (
          <Tooltip label={formatTableTimestamp(date!, true, i18n.language === 'zh-TW' ? 'zh-TW' : 'en-US')}>
            <Text size="sm">{formatRelativeTime(date!, i18n.language === 'zh-TW' ? 'zh-TW' : 'en-US')}</Text>
          </Tooltip>
        );
      },
      sortable: true,
      width: 150,
    },
    {
      key: 'updated',
      label: t('models:list.columns.updated'),
      render: (model) => {
        if (!model.updatedAt) {
          return <Text size="sm">—</Text>;
        }
        return (
          <Tooltip label={formatTableTimestamp(model.updatedAt, true, i18n.language === 'zh-TW' ? 'zh-TW' : 'en-US')}>
            <Text size="sm">{formatRelativeTime(model.updatedAt, i18n.language === 'zh-TW' ? 'zh-TW' : 'en-US')}</Text>
          </Tooltip>
        );
      },
      sortable: true,
      width: 150,
    },
  ];

  const actions = (model: Model) => {
    const hasActionMenuPermissions = permissions.models.update || permissions.models.delete;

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
            on="models"
            yes={
              <Menu.Item leftSection={<Icons.Edit size={16} />} onClick={() => onEdit?.(model)}>
                {t('common:action.edit')}
              </Menu.Item>
            }
          />
          <Can
            perform="delete"
            on="models"
            yes={
              <>
                {permissions.models.update && <Menu.Divider />}
                <Menu.Item
                  leftSection={<Icons.Trash size={16} />}
                  color="red"
                  onClick={() => onDelete?.(model.id)}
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
    <ServerPaginatedDataTable
      data={data}
      columns={columns}
      loading={isLoading}
      actions={actions}
      height={height}
      stickyHeader
      emptyMessage={t('models:list.noModels')}
      currentPage={currentPage}
      pageSize={pageSize}
      searchTerm={searchTerm}
      ordering={ordering}
      onPageChange={onPageChange}
      onPageSizeChange={onPageSizeChange}
      onSearchChange={onSearchChange}
      onSearchClear={onSearchClear}
      onSortingChange={onSortingChange}
      filters={filters}
    />
  );
}