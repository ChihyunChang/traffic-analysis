import { ActionIcon, Box, Menu, Text, Tooltip } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Icons } from '@/components/icons';
import { ConfirmationDialog } from '@/components/ui';
import { LicenseFilters } from '@/components/ui/filters/license-filters';
import type { ServerDataTableColumn } from '@/components/ui/server-paginated-data-table';
import { ServerPaginatedDataTable } from '@/components/ui/server-paginated-data-table';
import { formatRelativeTime, formatTableTimestamp } from '@/lib/display-utils';
import { handleError } from '@/lib/errors/error-handler';
import { useDeleteLicense, useUpdateLicense } from '@/lib/queries/license';
import { Can, useRBAC } from '@/lib/rbac';
import { highlightSearchTerm } from '@/lib/utils';
import type { UILicense } from '@/types/api';
import type { PaginatedResponse } from '@/types/pagination';

interface LicensesTablePaginatedProps {
  data: PaginatedResponse<UILicense>;
  isLoading: boolean;
  onEdit?: (license: UILicense) => void;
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
  onFilterChange?: (key: string, value: string | undefined) => void;
  getFilterValue?: (key: string) => string | undefined;
}


export function LicensesTablePaginated({
  data,
  isLoading,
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
  onFilterChange,
  getFilterValue,
}: LicensesTablePaginatedProps) {
  const { t, i18n } = useTranslation(['licenses', 'common']);
  const { permissions } = useRBAC();
  const [licenseToDelete, setLicenseToDelete] = useState<UILicense | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const deleteLicenseMutation = useDeleteLicense();
  const updateLicenseMutation = useUpdateLicense();

  const handleDeleteLicense = (license: UILicense) => {
    setLicenseToDelete(license);
    setShowDeleteModal(true);
  };

  const confirmDeleteLicense = async () => {
    if (!licenseToDelete) return;
    
    try {
      await deleteLicenseMutation.mutateAsync(licenseToDelete.id);
      notifications.show({
        color: 'green',
        message: t('licenses:notifications.deleteSuccessMessage'),
        title: t('licenses:notifications.deleteSuccess'),
      });
    } catch (error) {
      handleError(error, {
        action: 'delete',
        resource: 'license',
      }, {
        showNotification: true,
        t,
      });
    } finally {
      setShowDeleteModal(false);
      setLicenseToDelete(null);
    }
  };

  const handleSetDefault = async (license: UILicense) => {
    if (license.is_default) return;
    
    try {
      await updateLicenseMutation.mutateAsync({
        data: { description: license.description, is_default: true },
        id: license.id,
      });
      // Notification is handled by the useUpdateLicense hook
    } catch (error) {
      // Error notification is also handled by the useUpdateLicense hook
      console.error('Failed to set default license:', error);
    }
  };

  const columns: ServerDataTableColumn<UILicense>[] = [
    {
      key: 'is_default',
      label: '',
      render: (license) => (
        <Tooltip
          label={license.is_default ? t('licenses:defaultLicense') : t('licenses:setAsDefault')}
          withArrow
        >
          <ActionIcon
            variant={license.is_default ? 'filled' : 'subtle'}
            color="yellow"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              handleSetDefault(license);
            }}
            style={{ cursor: license.is_default ? 'default' : 'pointer' }}
          >
            {license.is_default ? <Icons.StarFilled size={16} /> : <Icons.Star size={16} />}
          </ActionIcon>
        </Tooltip>
      ),
      sortable: false,
      width: 50,
    },
    {
      key: 'name',
      label: t('licenses:table.name'),
      render: (license, searchTerm) => {
        if (searchTerm) {
          return (
            <Box>
              <div style={{ fontSize: '14px', fontWeight: 500 }}>
                {highlightSearchTerm(license.name, searchTerm)}
              </div>
              {license.description && (
                <Text size="xs" c="dimmed" lineClamp={1}>
                  {highlightSearchTerm(license.description, searchTerm)}
                </Text>
              )}
            </Box>
          );
        }
        return (
          <Box>
            <Text fw={500} size="sm">
              {license.name}
            </Text>
            {license.description && (
              <Text size="xs" c="dimmed" lineClamp={1}>
                {license.description}
              </Text>
            )}
          </Box>
        );
      },
      sortable: true,
    },
    {
      key: 'file_name',
      label: t('licenses:table.fileName'),
      render: (license, searchTerm) => {
        const fileName = license.stored_filename || '';
        if (searchTerm) {
          return (
            <div style={{ color: 'var(--mantine-color-dimmed)', fontSize: '14px' }}>
              {highlightSearchTerm(fileName, searchTerm)}
            </div>
          );
        }
        return (
          <Text size="sm" c="dimmed">
            {fileName}
          </Text>
        );
      },
      sortable: false,
    },
    {
      key: 'uploaded_by',
      label: t('licenses:table.creator'),
      render: (license, searchTerm) => {
        const creator = license.created_user?.username || '';
        if (searchTerm) {
          return (
            <div style={{ fontSize: '14px' }}>
              {highlightSearchTerm(creator, searchTerm)}
            </div>
          );
        }
        return <Text size="sm">{creator}</Text>;
      },
      sortable: false,
    },
    {
      key: 'created_time',
      label: t('licenses:table.created'),
      render: (license) => {
        const createdTime = license.created_time;
        return createdTime ? (
          <Tooltip label={formatTableTimestamp(createdTime, true, i18n.language)}>
            <Text size="sm">{formatRelativeTime(createdTime, i18n.language)}</Text>
          </Tooltip>
        ) : (
          <Text size="sm" c="dimmed">-</Text>
        );
      },
      sortable: true,
      width: 150,
    },
    {
      key: 'updated_time',
      label: t('licenses:table.updated'),
      render: (license) => {
        return license.updated_time ? (
          <Tooltip label={formatTableTimestamp(license.updated_time, true, i18n.language)}>
            <Text size="sm">{formatRelativeTime(license.updated_time, i18n.language)}</Text>
          </Tooltip>
        ) : (
          <Text size="sm" c="dimmed">-</Text>
        );
      },
      sortable: true,
      width: 150,
    },
  ];

  const actions = (license: UILicense) => {
    const hasAnyAction = permissions.licenses.update || permissions.licenses.delete;
    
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
          <Can perform="update" on="licenses" yes={
            <Menu.Item
              leftSection={<Icons.Edit size={16} />}
              onClick={() => onEdit?.(license)}
            >
              {t('common:action.edit')}
            </Menu.Item>
          } />
          
          <Can perform="delete" on="licenses" yes={
            <>
              <Menu.Divider />
              <Menu.Item
                leftSection={<Icons.Trash size={16} />}
                color="red"
                onClick={() => handleDeleteLicense(license)}
              >
                {t('common:action.delete')}
              </Menu.Item>
            </>
          } />
        </Menu.Dropdown>
      </Menu>
    );
  };

  return (
    <>
      <ServerPaginatedDataTable
        data={data}
        columns={columns}
        loading={isLoading}
        actions={actions}
        height={height}
        stickyHeader
        emptyMessage={t('licenses:noLicenses')}
        currentPage={currentPage}
        pageSize={pageSize}
        searchTerm={searchTerm}
        ordering={ordering}
        onPageChange={onPageChange}
        onPageSizeChange={onPageSizeChange}
        onSearchChange={onSearchChange}
        onSearchClear={onSearchClear}
        onSortingChange={onSortingChange}
        filters={
          onFilterChange && getFilterValue ? (
            <LicenseFilters
              isDefault={getFilterValue('is_default')}
              onIsDefaultChange={(value) => onFilterChange('is_default', value)}
              loading={isLoading}
            />
          ) : undefined
        }
      />

      {/* Delete Confirmation Dialog */}
      <ConfirmationDialog
        opened={showDeleteModal}
        onClose={() => {
          setShowDeleteModal(false);
          setLicenseToDelete(null);
        }}
        onConfirm={confirmDeleteLicense}
        title={t('licenses:delete.title')}
        message={licenseToDelete ? t('licenses:delete.message', { name: licenseToDelete.name }) : ''}
        confirmText={t('licenses:delete.confirm')}
        cancelText={t('licenses:delete.cancel')}
        confirmColor="red"
        loading={deleteLicenseMutation.isPending}
      />
    </>
  );
}