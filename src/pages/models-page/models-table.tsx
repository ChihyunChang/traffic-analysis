import { ActionIcon, Badge, Box, Group, Menu, Text, Tooltip } from '@mantine/core';
import { useTranslation } from 'react-i18next';

import { Icons } from '../../components/icons';
import type { DataTableColumn } from '../../components/ui/data-table';
import { DataTable } from '../../components/ui/data-table';
import { getTaskTypeColor, MODEL_TASK_TYPES } from '../../lib/constants/task-types';
import { formatRelativeTime, formatTableTimestamp } from '../../lib/display-utils';
import { Can, useRBAC } from '../../lib/rbac';
import type { Model } from '../../lib/store/model-store';
import { highlightSearchTerm } from '../../lib/utils';

interface ModelTableProps {
  models: Model[];
  isLoading: boolean;
  onDelete?: (id: string) => void;
  onEdit?: (model: Model) => void;
}

export function ModelsTable({ models, isLoading, onDelete, onEdit }: ModelTableProps) {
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

  const columns: DataTableColumn<Model>[] = [
    {
      key: 'name',
      label: t('models:list.columns.name'),
      render: (model, globalFilter) => {
        const modelName = model.name || model.modelName || 'Model';
        const modelId = model.id;
        
        if (globalFilter) {
          return (
            <Box>
              <Text fw={500} size="sm">
                {highlightSearchTerm(modelName, globalFilter)}
              </Text>
              {modelId && (
                <Text size="xs" c="dimmed" mt={2}>
                  ID: {highlightSearchTerm(modelId, globalFilter)}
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
        // Show kind if available, otherwise fall back to task or type
        const extendedModel = model as Model & { kind?: string; task?: string; format?: string };
        const taskType = extendedModel.kind || extendedModel.task || model.type;
        const typeInfo = getTaskTypeInfo(taskType);
        return (
          <Group gap="xs">
            <Badge color={typeInfo.color} variant="light" size="md">
              {typeInfo.label}
            </Badge>
            {extendedModel.format && (
              <Badge color="gray" variant="outline" size="sm">
                {extendedModel.format?.toUpperCase()}
              </Badge>
            )}
          </Group>
        );
      },
      sortable: true,
      width: 180,
    },
    {
      key: 'createdAt',
      label: t('models:list.columns.created'),
      render: (model) => {
        const locale = i18n.language === 'zh-TW' ? 'zh-TW' : 'en-US';
        const relativeTime = formatRelativeTime(model.createdAt, locale);
        const absoluteTime = formatTableTimestamp(model.createdAt, true, locale);

        return (
          <Tooltip label={absoluteTime} withArrow>
            <Text size="sm" c="dimmed">
              {relativeTime}
            </Text>
          </Tooltip>
        );
      },
      sortable: true,
      width: 140,
    },
    {
      key: 'updatedAt',
      label: t('models:list.columns.updated'),
      render: (model) => {
        if (!model.updatedAt) {
          return (
            <Text size="sm" c="dimmed">
              —
            </Text>
          );
        }
        const locale = i18n.language === 'zh-TW' ? 'zh-TW' : 'en-US';
        const relativeTime = formatRelativeTime(model.updatedAt, locale);
        const absoluteTime = formatTableTimestamp(model.updatedAt, true, locale);

        return (
          <Tooltip label={absoluteTime} withArrow>
            <Text size="sm" c="dimmed">
              {relativeTime}
            </Text>
          </Tooltip>
        );
      },
      sortable: true,
      width: 140,
    },
    {
      key: 'creator',
      label: t('models:list.columns.creator'),
      render: (model) => {
        return (
          <Text size="sm" c="dimmed">
            {model.creator || '—'}
          </Text>
        );
      },
      width: 120,
    },
  ];

  // Actions for each row
  const renderActions = (model: Model) => {
    const hasAnyAction = permissions.models.update || permissions.models.delete;

    if (!hasAnyAction) {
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
                {t('models:actions.edit')}
              </Menu.Item>
            }
          />

          <Can
            perform="delete"
            on="models"
            yes={
              <>
                <Menu.Divider />
                <Menu.Item
                  leftSection={<Icons.Trash size={16} />}
                  color="red"
                  onClick={() => onDelete?.(model.id)}
                >
                  {t('models:actions.delete')}
                </Menu.Item>
              </>
            }
          />
        </Menu.Dropdown>
      </Menu>
    );
  };

  return (
    <DataTable<Model>
      data={models}
      columns={columns}
      loading={isLoading}
      pageSize={10}
      showPagination={true}
      actions={renderActions}
      emptyMessage={t('models:list.empty')}
      defaultSort={{ direction: 'desc', key: 'createdAt' }}
      stickyHeader={true}
      height={700}
      enableGlobalFilter={true}
    />
  );
}
