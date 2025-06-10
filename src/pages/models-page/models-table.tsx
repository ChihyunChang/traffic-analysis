import { ActionIcon, Badge, Group, Menu, Text, Tooltip } from '@mantine/core';
import { useTranslation } from 'react-i18next';

import { Icons } from '../../components/icons';
import type { DataTableColumn } from '../../components/ui/data-table';
import { DataTable } from '../../components/ui/data-table';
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
    switch (type) {
      case 'intersection': // New kind value
        return {
          color: 'blue',
          label: t('common:taskType.intersection'),
        };
      case 'trafficStatistics': // Legacy task value
        return {
          color: 'blue',
          label: t('common:taskType.trafficStatistics'),
        };
      case 'train': // New kind value
        return {
          color: 'green',
          label: t('common:taskType.train'),
        };
      case 'trainDetection': // Legacy task value
        return {
          color: 'green',
          label: t('common:taskType.trainDetection'),
        };
      default:
        return {
          color: 'gray',
          label: type,
        };
    }
  };

  const columns: DataTableColumn<Model>[] = [
    {
      key: 'modelName',
      label: t('models:list.columns.sourceName'),
      render: (model, globalFilter) => {
        const displayName = model.modelName || '-';
        if (globalFilter && model.modelName) {
          return (
            <Text fw={500} size="sm">
              {highlightSearchTerm(displayName, globalFilter)}
            </Text>
          );
        }
        return (
          <Text fw={500} size="sm">
            {displayName}
          </Text>
        );
      },
      sortable: true,
    },
    {
      key: 'name',
      label: t('models:list.columns.inferenceName'),
      render: (model, globalFilter) => {
        const displayName = model.name || '-';
        if (globalFilter && model.name) {
          return (
            <Text fw={500} size="sm">
              {highlightSearchTerm(displayName, globalFilter)}
            </Text>
          );
        }
        return (
          <Text fw={500} size="sm">
            {displayName}
          </Text>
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
