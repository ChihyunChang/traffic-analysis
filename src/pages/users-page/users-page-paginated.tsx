import { Button } from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import { notifications } from '@mantine/notifications';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Icons } from '@/components/icons';
import { PageLayout } from '@/components/page-layout/page-layout';
import { ConfirmationDialog } from '@/components/ui';
import { usePagination } from '@/hooks/use-pagination';
import { handleError } from '@/lib/errors/error-handler';
import { usePageTableHeight } from '@/lib/hooks';
import { useDeleteUser, useToggleUserStatus, useUsersPaginated } from '@/lib/queries/user';
import { Can } from '@/lib/rbac';
import type { User } from '@/lib/validator/user';

import { UserCreateDialog } from './user-create-dialog';
import { UserEdit } from './user-edit';
import { UsersTablePaginated } from './users-table-paginated';

export function UsersPagePaginated() {
  const { t } = useTranslation(['users', 'common']);
  const [opened, { open, close }] = useDisclosure(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [userToDelete, setUserToDelete] = useState<User | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  
  // Dynamic table height calculation
  const { tableHeight } = usePageTableHeight();

  // Use pagination hook with user-specific search fields
  const {
    page,
    pageSize,
    debouncedSearchTerm,
    ordering,
    onPageChange,
    onPageSizeChange,
    onSearchChange,
    onSearchClear,
    onSortingChange,
    onFilterChange,
    getFilterValue,
    queryParams,
  } = usePagination(10, ['username', 'email']); // Users can search by username or email

  // Use paginated users query
  const { data: usersData, isLoading, refetch } = useUsersPaginated(queryParams);
  const toggleStatusMutation = useToggleUserStatus();
  const deleteUserMutation = useDeleteUser();

  // Default empty data if loading
  const paginatedData = usersData || {
    count: 0,
    next: null,
    previous: null,
    results: [],
  };

  const handleEditUser = useCallback((user: User) => {
    setEditingUser(user);
  }, []);

  const handleDeleteUser = useCallback((user: User) => {
    setUserToDelete(user);
    setShowDeleteModal(true);
  }, []);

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
      refetch(); // Refresh data after deletion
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

  const handleToggleStatus = useCallback(async (user: User) => {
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
      refetch(); // Refresh data after status change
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
  }, [toggleStatusMutation, t, refetch]);

  const handleCreateSuccess = useCallback(() => {
    close();
    refetch(); // Refresh data after creation
  }, [close, refetch]);

  const handleEditSuccess = useCallback(() => {
    setEditingUser(null);
    refetch(); // Refresh data after edit
  }, [refetch]);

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
        {/* Users Table with Server-side Pagination */}
        <UsersTablePaginated
          data={paginatedData}
          isLoading={isLoading}
          onDelete={handleDeleteUser}
          onEdit={handleEditUser}
          onToggleStatus={handleToggleStatus}
          height={tableHeight}
          currentPage={page}
          pageSize={pageSize}
          searchTerm={debouncedSearchTerm}
          ordering={ordering}
          onPageChange={onPageChange}
          onPageSizeChange={onPageSizeChange}
          onSearchChange={onSearchChange}
          onSearchClear={onSearchClear}
          onSortingChange={onSortingChange}
          onFilterChange={onFilterChange}
          getFilterValue={getFilterValue}
        />
      </PageLayout>

      <UserCreateDialog opened={opened} onClose={close} onSuccess={handleCreateSuccess} />

      {editingUser && (
        <UserEdit
          user={editingUser}
          opened={!!editingUser}
          onClose={() => setEditingUser(null)}
          onSuccess={handleEditSuccess}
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