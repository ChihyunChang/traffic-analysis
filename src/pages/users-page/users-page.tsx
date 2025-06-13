import { ActionIcon, Badge, Button, Group, Menu, Stack, Text, Tooltip } from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import { notifications } from '@mantine/notifications';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Icons } from '@/components/icons';
import { PageLayout } from '@/components/page-layout/page-layout';
import { ConfirmationDialog,DataTable } from '@/components/ui';
import { formatRelativeTime, formatTableTimestamp, formatUserDisplayName } from '@/lib/display-utils';
import { handleError } from '@/lib/errors/error-handler';
import { usePageTableHeight } from '@/lib/hooks';
import { useDeleteUser, useToggleUserStatus, useUsers } from '@/lib/queries/user';
import { Can, useRBAC } from '@/lib/rbac';
import { highlightSearchTerm } from '@/lib/utils';
import type { User } from '@/lib/validator/user';

import { UserCreateDialog } from './user-create-dialog';
import { UserEdit } from './user-edit';

export function UsersPage() {
  const { t, i18n } = useTranslation(['users', 'common']);
  const [opened, { open, close }] = useDisclosure(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [userToDelete, setUserToDelete] = useState<User | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  
  // Dynamic table height calculation
  const { tableHeight } = usePageTableHeight();
  const { data, isLoading } = useUsers();
  const toggleStatusMutation = useToggleUserStatus();
  const deleteUserMutation = useDeleteUser();
  const { permissions } = useRBAC();

  const handleEditUser = (user: User) => {
    setEditingUser(user);
  };

  const handleDeleteUser = (user: User) => {
    setUserToDelete(user);
    setShowDeleteModal(true);
  };

  const confirmDeleteUser = async () => {
    if (!userToDelete) return;

    try {
      await deleteUserMutation.mutateAsync(userToDelete.id);
      notifications.show({
        color: 'green',
        message: t('users:notifications.deleteSuccessMessage'),
        title: t('users:notifications.deleteSuccess'),
      });
      setShowDeleteModal(false);
      setUserToDelete(null);
    } catch (error) {
      handleError(
        error,
        {
          action: 'delete',
          resource: 'user',
        },
        {
          showNotification: true,
          t,
        }
      );
    }
  };

  const handleToggleStatus = async (user: User) => {
    const newStatus = !(user.is_active ?? true);
    try {
      await toggleStatusMutation.mutateAsync({
        active: newStatus,
        id: user.id,
      });
      notifications.show({
        color: 'green',
        message: newStatus
          ? t('users:notifications.userEnabled')
          : t('users:notifications.userDisabled'),
        title: t('users:notifications.statusUpdated'),
      });
    } catch (error) {
      handleError(
        error,
        {
          action: newStatus ? 'enable' : 'disable',
          resource: 'user',
        },
        {
          showNotification: true,
          t,
        }
      );
    }
  };

  const columns = [
    {
      key: 'username',
      label: t('users:table.username'),
      render: (user: User, globalFilter?: string) => {
        const displayName = formatUserDisplayName(user);
        const showFullName = displayName !== user.username;
        
        return (
          <Stack gap={2}>
            <Text fw={500} size="sm">
              {globalFilter ? highlightSearchTerm(user.username, globalFilter) : user.username}
            </Text>
            {showFullName && (
              <Text size="xs" c="dimmed">
                {displayName}
              </Text>
            )}
          </Stack>
        );
      },
    },
    {
      key: 'email',
      label: t('users:table.email'),
      render: (user: User, globalFilter?: string) => {
        if (globalFilter) {
          return (
            <div style={{ color: 'var(--mantine-color-dimmed)', fontSize: '14px' }}>
              {highlightSearchTerm(user.email, globalFilter)}
            </div>
          );
        }
        return (
          <Text size="sm" c="dimmed">
            {user.email}
          </Text>
        );
      },
    },
    {
      key: 'groups',
      label: t('users:table.role'),
      render: (user: User) => {
        // If user is superuser, show only superuser badge
        if (user.is_superuser) {
          return (
            <Badge variant="filled" color="red" size="md">
              {t('users:role.superuser')}
            </Badge>
          );
        }

        const groups = user.groups || [];
        return (
          <Group gap={4} wrap="nowrap">
            {groups.length > 0 ? (
              groups.map((group) => (
                <Badge
                  key={group}
                  variant="light"
                  color={group === 'admin' ? 'blue' : 'gray'}
                  size="md"
                >
                  {t(`users:role.${group}`)}
                </Badge>
              ))
            ) : (
              <Badge variant="light" color="gray" size="md">
                {t('users:profile.noRole')}
              </Badge>
            )}
          </Group>
        );
      },
      width: 180,
    },
    {
      key: 'status',
      label: t('users:table.status'),
      render: (user: User) => {
        const isActive = user.is_active ?? true;
        return (
          <Badge variant="light" color={isActive ? 'green' : 'red'} size="md">
            {isActive ? t('users:status.active') : t('users:status.disabled')}
          </Badge>
        );
      },
      width: 100,
    },
    {
      key: 'date_joined',
      label: t('users:table.created'),
      render: (user: User) => {
        const locale = i18n.language === 'zh-TW' ? 'zh-TW' : 'en-US';
        const relativeTime = formatRelativeTime(user.date_joined, locale);
        const absoluteTime = formatTableTimestamp(user.date_joined, true, locale);
        
        return (
          <Tooltip label={absoluteTime} withArrow>
            <Text size="sm">{relativeTime}</Text>
          </Tooltip>
        );
      },
      width: 140,
    },
  ];

  const actions = (user: User) => {
    // Don't show actions for superuser
    if (user.is_superuser) {
      return (
        <ActionIcon variant="subtle" color="gray" disabled>
          <Icons.Lock size={16} />
        </ActionIcon>
      );
    }

    // Check if user has any user management permissions
    const canEdit = permissions.users.create || permissions.users.enable || permissions.users.disable;
    
    if (!canEdit) {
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
          <Can perform="create" on="users" yes={
            <Menu.Item leftSection={<Icons.Edit size={16} />} onClick={() => handleEditUser(user)}>
              {t('common:action.edit')}
            </Menu.Item>
          } />
          
          <Can perform={(user.is_active ?? true) ? 'disable' : 'enable'} on="users" yes={
            <Menu.Item
              leftSection={
                (user.is_active ?? true) ? <Icons.UserOff size={16} /> : <Icons.UserCheck size={16} />
              }
              onClick={() => handleToggleStatus(user)}
            >
              {(user.is_active ?? true) ? t('users:action.disable') : t('users:action.enable')}
            </Menu.Item>
          } />
          
          <Can perform="create" on="users" yes={
            <>
              <Menu.Divider />
              <Menu.Item
                leftSection={<Icons.Trash size={16} />}
                color="red"
                onClick={() => handleDeleteUser(user)}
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
        title={t('users:title')}
        description={t('users:description')}
        actions={
          <Can perform="create" on="users" yes={
            <Button leftSection={<Icons.Plus size={16} />} onClick={open} color="blue">
              {t('users:form.createUser')}
            </Button>
          } />
        }
      >
        <Stack gap="lg">
          <DataTable<User>
            data={(data?.results || []) as User[]}
            columns={columns}
            loading={isLoading}
            actions={actions}
            height={tableHeight}
            emptyMessage={t('users:noUsers')}
            showPagination={true}
            pageSize={10}
            enableGlobalFilter={true}
          />
        </Stack>
      </PageLayout>

      <UserCreateDialog opened={opened} onClose={close} onSuccess={close} />

      {editingUser && (
        <UserEdit
          user={editingUser}
          opened={!!editingUser}
          onClose={() => setEditingUser(null)}
          onSuccess={() => setEditingUser(null)}
        />
      )}

      {/* Delete Confirmation Dialog */}
      <ConfirmationDialog
        opened={showDeleteModal}
        onClose={() => {
          setShowDeleteModal(false);
          setUserToDelete(null);
        }}
        onConfirm={confirmDeleteUser}
        title={t('users:confirmDelete.title')}
        message={userToDelete ? t('users:confirmDelete.message', { name: userToDelete.username }) : ''}
        confirmText={t('users:confirmDelete.confirm')}
        cancelText={t('users:confirmDelete.cancel')}
        confirmColor="red"
        loading={deleteUserMutation.isPending}
      />
    </>
  );
}
