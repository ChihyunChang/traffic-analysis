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
    created_time: uiLicense.created_time,
    created_user: uiLicense.created_user || { id: '', username: 'unknown' },
    description: uiLicense.description || '',
    id: uiLicense.id,
    is_default: uiLicense.is_default,
    name: uiLicense.name,
    stored_filename: uiLicense.stored_filename,
    updated_time: uiLicense.updated_time,
  };
}

export function LicensesPage() {
  const { t } = useTranslation(['licenses', 'common']);
  const { tableHeight } = usePageTableHeight();
  const { data, isLoading } = useLicenses();
  
  // Map the response to UILicense format (now UILicense matches API License structure)
  const licenses: UILicense[] = data?.results.map(license => {
    return {
      created_time: license.created_time,
      created_user: license.created_user || { id: '', username: 'unknown' },
      description: license.description || '',
      id: license.id,
      is_default: license.is_default,
      name: license.name,
      stored_filename: license.stored_filename,
      updated_time: license.updated_time,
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
                    data: { description: license.description, is_default: true },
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
        const fileName = license.stored_filename || '';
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
              {highlightSearchTerm(license.created_user?.username || 'Unknown', globalFilter)}
            </div>
          );
        }
        return <Text size="sm">{license.created_user?.username || 'Unknown'}</Text>;
      },
    },
    {
      key: 'created_time',
      label: t('licenses:table.created'),
      render: (license: UILicense) => {
        const createdTime = license.created_time;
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
