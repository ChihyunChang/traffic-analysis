import { ActionIcon, Badge, Group, Menu, Stack, Text, Tooltip } from '@mantine/core';
import { useTranslation } from 'react-i18next';

import { Icons } from '@/components/icons';
import { UserFilters } from '@/components/ui/filters/user-filters';
import type { ServerDataTableColumn } from '@/components/ui/server-paginated-data-table';
import { ServerPaginatedDataTable } from '@/components/ui/server-paginated-data-table';
import { formatRelativeTime, formatTableTimestamp, formatUserDisplayName } from '@/lib/display-utils';
import { Can, useRBAC } from '@/lib/rbac';
import { highlightSearchTerm } from '@/lib/utils';
import type { User } from '@/lib/validator/user';
import type { PaginatedResponse } from '@/types/pagination';

interface UsersTablePaginatedProps {
  data: PaginatedResponse<User>;
  isLoading: boolean;
  onDelete?: (user: User) => void;
  onEdit?: (user: User) => void;
  onToggleStatus?: (user: User) => void;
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

export function UsersTablePaginated({
  data,
  isLoading,
  onDelete,
  onEdit,
  onToggleStatus,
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
}: UsersTablePaginatedProps) {
  const { t, i18n } = useTranslation(['users', 'common']);
  const { permissions } = useRBAC();

  const columns: ServerDataTableColumn<User>[] = [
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
      sortable: true,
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
      sortable: false,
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
      sortable: false,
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
      sortable: true,
      width: 140,
    },
  ];

  const actions = (user: User): React.ReactNode => {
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
            <Menu.Item leftSection={<Icons.Edit size={16} />} onClick={() => onEdit?.(user)}>
              {t('common:action.edit')}
            </Menu.Item>
          } />
          
          <Can perform={(user.is_active ?? true) ? 'disable' : 'enable'} on="users" yes={
            <Menu.Item
              leftSection={
                (user.is_active ?? true) ? <Icons.UserOff size={16} /> : <Icons.UserCheck size={16} />
              }
              onClick={() => onToggleStatus?.(user)}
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
                onClick={() => onDelete?.(user)}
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
    <ServerPaginatedDataTable
      data={data}
      columns={columns}
      loading={isLoading}
      actions={actions}
      height={height}
      stickyHeader
      emptyMessage={t('users:noUsers')}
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
          <UserFilters
            group={getFilterValue('group')}
            onGroupChange={(value) => onFilterChange('group', value)}
            loading={isLoading}
          />
        ) : undefined
      }
    />
  );
}