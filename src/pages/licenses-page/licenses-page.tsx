import { ActionIcon, Button, Menu, Stack, Text, Tooltip } from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import { notifications } from '@mantine/notifications';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Icons } from '@/components/icons';
import { LicenseCreateDialog, LicenseEditDialog } from '@/components/license';
import { PageLayout } from '@/components/page-layout/page-layout';
import { ConfirmationDialog,DataTable } from '@/components/ui';
import { handleError } from '@/lib/errors/error-handler';
import { usePageTableHeight } from '@/lib/hooks';
import { useDeleteLicense, useLicenses, useUpdateLicense } from '@/lib/queries/license';
import { Can, useRBAC } from '@/lib/rbac';
import { highlightSearchTerm } from '@/lib/utils';
import type { License as ValidatorLicense } from '@/lib/validator/license';
import type { UILicense } from '@/types/api';

// Map UILicense to ValidatorLicense format
function mapUILicenseToValidatorLicense(uiLicense: UILicense): ValidatorLicense {
  return {
    expires_at: uiLicense.expires_at,
    file_name: uiLicense.file_name || uiLicense.stored_filename || '',
    file_size: uiLicense.file_size || 0,
    id: uiLicense.id,
    is_default: uiLicense.is_default,
    name: uiLicense.name,
    description: uiLicense.description,
    status: uiLicense.status || 'active',
    uploaded_at: uiLicense.uploaded_at || uiLicense.created_time,
    uploaded_by: uiLicense.uploaded_by || uiLicense.created_user?.username || 'unknown',
    stored_filename: uiLicense.stored_filename || '',
    created_time: uiLicense.created_time || '',
    updated_time: uiLicense.updated_time || '',
    created_user: uiLicense.created_user || { id: '', username: 'unknown' },
  };
}

export function LicensesPage() {
  const { t } = useTranslation(['licenses', 'common']);
  const { tableHeight } = usePageTableHeight();
  const { data, isLoading } = useLicenses();
  
  // Map the response to UILicense format
  const licenses: UILicense[] = data?.results.map(license => {
    // Check if it's already in UILicense format (from mock)
    if ('file_name' in license && 'uploaded_at' in license) {
      return license as unknown as UILicense;
    }
    
    // Otherwise map from API License format
    const apiLicense = license as {
      id: number;
      name: string;
      description?: string;
      stored_filename?: string;
      is_default: boolean;
      created_time: string;
      updated_time: string;
      created_user?: { username: string };
      expires_at?: string | null;
    };
    return {
      created_time: apiLicense.created_time,
      created_user: apiLicense.created_user,
      description: apiLicense.description || '',
      expires_at: apiLicense.expires_at || null,
      file_name: apiLicense.stored_filename || '',
      file_size: 0,
      id: apiLicense.id,
      is_default: apiLicense.is_default,
      
      name: apiLicense.name,
      
// UI specific fields
status: (apiLicense.expires_at && new Date(apiLicense.expires_at) < new Date() ? 'expired' : 'active') as 'active' | 'expired' | 'invalid',
      

stored_filename: apiLicense.stored_filename || '',
      
updated_time: apiLicense.updated_time,
      uploaded_at: apiLicense.created_time,
      uploaded_by: apiLicense.created_user?.username || 'unknown'
    } as UILicense;
  }) || [];
  const [opened, { open, close }] = useDisclosure(false);
  const [editingLicense, setEditingLicense] = useState<UILicense | null>(null);
  const [licenseToDelete, setLicenseToDelete] = useState<UILicense | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const deleteLicenseMutation = useDeleteLicense();
  const updateLicenseMutation = useUpdateLicense();
  const { permissions } = useRBAC();

  const handleEditLicense = (license: UILicense) => {
    setEditingLicense(license);
  };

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

  const columns = [
    {
      key: 'is_default',
      label: '',
      render: (license: UILicense) => (
        <Tooltip
          label={license.is_default ? t('licenses:defaultLicense') : t('licenses:setAsDefault')}
          withArrow
        >
          <ActionIcon
            variant={license.is_default ? 'filled' : 'subtle'}
            color="yellow"
            size="sm"
            onClick={async (e) => {
              e.stopPropagation();
              if (!license.is_default) {
                try {
                  await updateLicenseMutation.mutateAsync({
                    data: { is_default: true },
                    id: license.id,
                  });
                  notifications.show({
                    color: 'green',
                    message: t('licenses:notifications.defaultSetMessage'),
                    title: t('licenses:notifications.defaultSet'),
                  });
                } catch (error) {
                  handleError(error, {
                    action: 'update',
                    resource: 'license',
                  }, {
                    showNotification: true,
                    t,
                  });
                }
              }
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
      render: (license: UILicense, globalFilter?: string) => {
        // Return highlighted content directly without Text wrapper to preserve highlight styles
        if (globalFilter) {
          return (
            <div style={{ fontSize: '14px', fontWeight: 500 }}>
              {highlightSearchTerm(license.name, globalFilter)}
            </div>
          );
        }
        return (
          <Text fw={500} size="sm">
            {license.name}
          </Text>
        );
      },
    },
    {
      key: 'file_name',
      label: t('licenses:table.fileName'),
      render: (license: UILicense, globalFilter?: string) => {
        const fileName = license.stored_filename || license.file_name || '';
        // Return highlighted content directly without Text wrapper to preserve highlight styles
        if (globalFilter) {
          return (
            <div style={{ color: 'var(--mantine-color-dimmed)', fontSize: '14px' }}>
              {highlightSearchTerm(fileName, globalFilter)}
            </div>
          );
        }
        return (
          <Text size="sm" c="dimmed">
            {fileName}
          </Text>
        );
      },
    },
    {
      key: 'uploaded_by',
      label: t('licenses:table.creator'),
      render: (license: UILicense, globalFilter?: string) => {
        // Return highlighted content directly without Text wrapper to preserve highlight styles
        if (globalFilter) {
          return (
            <div style={{ fontSize: '14px' }}>
              {highlightSearchTerm(license.uploaded_by || '', globalFilter)}
            </div>
          );
        }
        return <Text size="sm">{license.uploaded_by || ''}</Text>;
      },
    },
    {
      key: 'created_time',
      label: t('licenses:table.created'),
      render: (license: UILicense) => {
        const createdTime = license.created_time || license.uploaded_at;
        return createdTime ? (
          <Text size="sm">{new Date(createdTime).toLocaleDateString()}</Text>
        ) : (
          <Text size="sm" c="dimmed">-</Text>
        );
      },
      sortable: true,
      width: 120,
    },
    {
      key: 'updated_time',
      label: t('licenses:table.updated'),
      render: (license: UILicense) => {
        return license.updated_time ? (
          <Text size="sm">{new Date(license.updated_time).toLocaleDateString()}</Text>
        ) : (
          <Text size="sm" c="dimmed">-</Text>
        );
      },
      sortable: true,
      width: 120,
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
              onClick={() => handleEditLicense(license)}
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
      <PageLayout
        title={t('licenses:page.title')}
        description={t('licenses:page.description')}
        actions={
          <Can perform="create" on="licenses" yes={
            <Button leftSection={<Icons.Plus size={16} />} onClick={open} color="blue">
              {t('licenses:actions.uploadLicense')}
            </Button>
          } />
        }
      >
        <Stack gap="lg">
          <DataTable<UILicense>
            data={licenses}
            columns={columns}
            loading={isLoading}
            actions={actions}
            height={tableHeight}
            emptyMessage={t('licenses:noLicenses')}
            defaultSort={{ direction: 'desc', key: 'created_time' }}
            showPagination={true}
            pageSize={10}
            enableGlobalFilter={true}
          />
        </Stack>
      </PageLayout>

      <LicenseCreateDialog opened={opened} onClose={close} />

      {editingLicense && (
        <LicenseEditDialog
          license={mapUILicenseToValidatorLicense(editingLicense)}
          opened={!!editingLicense}
          onClose={() => setEditingLicense(null)}
          onSuccess={() => setEditingLicense(null)}
        />
      )}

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
