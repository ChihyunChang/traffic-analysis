import {
  ActionIcon,
  Box,
  Group,
  Menu,
  Pagination,
  Paper,
  Select,
  Table,
  Text,
  TextInput,
  Tooltip,
} from '@mantine/core';
import {
  IconDots,
  IconDownload,
  IconEdit,
  IconLicense,
  IconStar,
  IconStarFilled,
  IconTrash,
} from '@tabler/icons-react';
import type { ColumnDef,PaginationState, SortingState } from '@tanstack/react-table';
import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from '@tanstack/react-table';
import { useMemo,useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';

import { formatRelativeTime, formatTableTimestamp } from '../../lib/display-utils';
import { useDeleteLicense, useLicenses, useSetDefaultLicense } from '../../lib/queries/license';
import { Can, useRBAC } from '../../lib/rbac';
import type { License } from '../../lib/validator/license';
import { Icons } from '../icons';
import { ConfirmationDialog,TableLoading } from '../ui';

interface LicenseTableProps {
  onEditLicense?: (license: License) => void;
  isLoading?: boolean;
}

export function LicenseTable({ onEditLicense, isLoading: externalIsLoading }: LicenseTableProps) {
  const { t, i18n } = useTranslation(['licenses', 'common']);
  const navigate = useNavigate();
  const { permissions } = useRBAC();
  const [page] = useState(1);
  const [size] = useState(10);
  const [sorting, setSorting] = useState<SortingState>([
    { desc: true, id: 'created_time' },
  ]);
  const [globalFilter, setGlobalFilter] = useState('');
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  });
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [licenseToDelete, setLicenseToDelete] = useState<License | null>(null);

  const { data, isLoading: queryIsLoading } = useLicenses({ page, size });
  const setDefaultMutation = useSetDefaultLicense();
  const deleteMutation = useDeleteLicense();
  
  // Use external loading state if provided, otherwise use query loading state
  const isLoading = externalIsLoading !== undefined ? externalIsLoading : queryIsLoading;


  const handleDelete = (license: License) => {
    setLicenseToDelete(license);
    setDeleteModalOpen(true);
  };

  const confirmDelete = () => {
    if (licenseToDelete) {
      deleteMutation.mutate(licenseToDelete.id);
      setDeleteModalOpen(false);
      setLicenseToDelete(null);
    }
  };


  const columns = useMemo<ColumnDef<License>[]>(
    () => [
      {
        accessorKey: 'name',
        cell: (info) => {
          const license = info.row.original;
          return (
            <Box>
              <Text fw={500}>{license.name}</Text>
              <Text size="xs" c="dimmed">
                {license.stored_filename || license.file_name}
              </Text>
              {license.description && (
                <Text size="xs" c="dimmed" lineClamp={1}>
                  {license.description}
                </Text>
              )}
            </Box>
          );
        },
        header: t('licenses:table.name'),
      },
      {
        accessorKey: 'created_user',
        cell: (info) => {
          const license = info.row.original;
          return (
            <Box>
              <Text size="sm">{license.created_user?.username || license.uploaded_by}</Text>
              <Text size="xs" c="dimmed">
                {t('licenses:table.creator')}
              </Text>
            </Box>
          );
        },
        header: t('licenses:table.creator'),
      },
      {
        accessorKey: 'created_time',
        cell: (info) => {
          const license = info.row.original;
          const createdTime = license.created_time || license.uploaded_at;
          const locale = i18n.language === 'zh-TW' ? 'zh-TW' : 'en-US';
          const relativeTime = formatRelativeTime(createdTime, locale);
          const absoluteTime = formatTableTimestamp(createdTime, true, locale);

          return (
            <Tooltip label={absoluteTime} withArrow>
              <Text size="sm" c="dimmed">
                {relativeTime}
              </Text>
            </Tooltip>
          );
        },
        header: t('licenses:table.created'),
        sortable: true,
        width: 140,
      },
      {
        accessorKey: 'updated_time',
        cell: (info) => {
          const license = info.row.original;
          const updatedTime = license.updated_time;
          if (!updatedTime) return <Text size="sm" c="dimmed">-</Text>;
          
          const locale = i18n.language === 'zh-TW' ? 'zh-TW' : 'en-US';
          const relativeTime = formatRelativeTime(updatedTime, locale);
          const absoluteTime = formatTableTimestamp(updatedTime, true, locale);

          return (
            <Tooltip label={absoluteTime} withArrow>
              <Text size="sm" c="dimmed">
                {relativeTime}
              </Text>
            </Tooltip>
          );
        },
        header: t('licenses:table.updated'),
        sortable: true,
        width: 140,
      },
      {
        accessorKey: 'is_default',
        cell: (info) => {
          const isDefault = info.getValue() as boolean;
          return (
            <Tooltip label={isDefault ? t('licenses:table.defaultLicense') : t('licenses:table.setAsDefault')}>
              <ActionIcon
                variant={isDefault ? 'filled' : 'subtle'}
                color="yellow"
                onClick={() => !isDefault && setDefaultMutation.mutate(info.row.original.id)}
                disabled={isDefault}
              >
                {isDefault ? <IconStarFilled size={16} /> : <IconStar size={16} />}
              </ActionIcon>
            </Tooltip>
          );
        },
        header: t('licenses:table.default'),
      },
      {
        accessorKey: 'id',
        cell: (info) => {
          const license = info.row.original;
          const hasAnyAction = permissions.licenses.update || permissions.licenses.delete;
          
          if (!hasAnyAction) {
            return null;
          }

          return (
            <Group gap="xs" justify="flex-end">
              <Can perform="update" on="licenses" yes={
                <Tooltip label={t('common:button.edit')}>
                  <ActionIcon
                    variant="subtle"
                    onClick={() => onEditLicense?.(license)}
                  >
                    <IconEdit size={16} />
                  </ActionIcon>
                </Tooltip>
              } />
              
              <Can perform="delete" on="licenses" yes={
                <Menu shadow="md" width={200}>
                  <Menu.Target>
                    <ActionIcon variant="subtle">
                      <IconDots size={16} />
                    </ActionIcon>
                  </Menu.Target>

                  <Menu.Dropdown>
                    <Menu.Item
                      leftSection={<IconDownload size={14} />}
                      onClick={() => {/* TODO: Implement download */}}
                    >
                      {t('licenses:actions.download')}
                    </Menu.Item>
                    <Menu.Divider />
                    <Menu.Item
                      color="red"
                      leftSection={<IconTrash size={14} />}
                      onClick={() => handleDelete(license)}
                    >
                      {t('licenses:actions.delete')}
                    </Menu.Item>
                  </Menu.Dropdown>
                </Menu>
              } />
            </Group>
          );
        },
        header: '',
      },
    ],
    [t, onEditLicense, setDefaultMutation, handleDelete, i18n.language, permissions.licenses.delete, permissions.licenses.update]
  );

  const licenses = data?.results || [];

  const table = useReactTable({
    columns,
    data: licenses,
    enableGlobalFilter: true,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    manualPagination: false,
    onGlobalFilterChange: setGlobalFilter,
    onPaginationChange: setPagination,
    onSortingChange: setSorting,
    state: {
      globalFilter,
      pagination,
      sorting,
    },
  });

  // Show loading state
  if (isLoading) {
    return (
      <TableLoading
        rows={5}
        columns={5}
        withPagination={true}
        withSearch={true}
        withActions={true}
      />
    );
  }

  // Show empty state
  if (licenses.length === 0) {
    return (
      <TableLoading
        noData={true}
        noDataMessage={t('licenses:noLicenses')}
        emptyIcon={<IconLicense size={48} opacity={0.7} />}
      />
    );
  }

  // Show table with data
  return (
    <Paper withBorder p="md">
      <Group justify="flex-end" mb="md">
        <TextInput
          placeholder={t('common:action.search')}
          value={globalFilter ?? ''}
          onChange={(e) => setGlobalFilter(e.target.value)}
          leftSection={<Icons.Search size={16} />}
          style={{ maxWidth: 300 }}
          radius="md"
          rightSection={
            globalFilter && (
              <ActionIcon
                size="sm"
                variant="subtle"
                onClick={() => setGlobalFilter('')}
                radius="sm"
              >
                <Icons.X size={16} />
              </ActionIcon>
            )
          }
          styles={{
            input: {
              paddingRight: globalFilter ? "36px" : undefined,
            },
          }}
        />
      </Group>

      <Table
        verticalSpacing="md"
        horizontalSpacing="md"
        striped
        withTableBorder
        mb="md"
      >
        <Table.Thead>
          {table.getHeaderGroups().map((headerGroup) => (
            <Table.Tr key={headerGroup.id}>
              {headerGroup.headers.map((header) => (
                <Table.Th
                  key={header.id}
                  onClick={header.column.getToggleSortingHandler()}
                  style={{
                    cursor: header.column.getCanSort() ? 'pointer' : 'default',
                    textAlign: header.id === 'is_default' ? 'center' : undefined,
                    width: header.id === 'id' ? 120 : header.id === 'is_default' ? 80 : 'auto',
                  }}
                >
                  <Group justify="space-between" style={{ flexWrap: 'nowrap' }}>
                    {flexRender(
                      header.column.columnDef.header,
                      header.getContext()
                    )}
                    {header.column.getCanSort() && (
                      <Box style={{ display: 'inline-block', width: 16 }}>
                        {header.column.getIsSorted() === 'asc' ? (
                          <Icons.ArrowUp size={16} />
                        ) : header.column.getIsSorted() === 'desc' ? (
                          <Icons.ArrowDown size={16} />
                        ) : (
                          <Icons.Sort size={16} style={{ opacity: 0.5 }} />
                        )}
                      </Box>
                    )}
                  </Group>
                </Table.Th>
              ))}
            </Table.Tr>
          ))}
        </Table.Thead>
        <Table.Tbody>
          {table.getRowModel().rows.map((row) => (
            <Table.Tr
              key={row.id}
              onClick={() => navigate(`/licenses/${row.original.id}`)}
              style={{
                cursor: 'pointer',
                transition: 'all 0.2s ease',
              }}
            >
              {row.getVisibleCells().map((cell) => (
                <Table.Td 
                  key={cell.id}
                  onClick={(e) => {
                    // Prevent row click for action columns
                    if (cell.column.id === 'id' || cell.column.id === 'is_default') {
                      e.stopPropagation();
                    }
                  }}
                  style={{
                    textAlign: cell.column.id === 'is_default' ? 'center' : undefined,
                  }}
                >
                  {flexRender(cell.column.columnDef.cell, cell.getContext())}
                </Table.Td>
              ))}
            </Table.Tr>
          ))}
        </Table.Tbody>
      </Table>

      <Group justify="space-between">
        <Group gap="xs">
          <Text size="sm">
            {t('common:pagination.showing')}{' '}
            {table.getState().pagination.pageIndex *
              table.getState().pagination.pageSize +
              1}{' '}
            -{' '}
            {Math.min(
              (table.getState().pagination.pageIndex + 1) *
                table.getState().pagination.pageSize,
              table.getFilteredRowModel().rows.length
            )}{' '}
            {t('common:pagination.of')}{' '}
            {table.getFilteredRowModel().rows.length}
          </Text>
          <Select
            size="xs"
            value={String(table.getState().pagination.pageSize)}
            onChange={(value) => table.setPageSize(Number(value))}
            data={['5', '10', '20', '30', '40', '50'].map((pageSize) => ({
              label: `${pageSize} ${t('common:pagination.per_page')}`,
              value: pageSize,
            }))}
            w={110}
            radius="xl"
          />
        </Group>
        <Pagination
          total={table.getPageCount()}
          value={table.getState().pagination.pageIndex + 1}
          onChange={(page) => table.setPageIndex(page - 1)}
          color="blue"
          size="sm"
          radius="xl"
          withEdges
        />
      </Group>

      {/* Delete Confirmation Dialog */}
      <ConfirmationDialog
        opened={deleteModalOpen}
        onClose={() => {
          setDeleteModalOpen(false);
          setLicenseToDelete(null);
        }}
        onConfirm={confirmDelete}
        title={t('licenses:delete.title')}
        message={licenseToDelete ? t('licenses:delete.message', { name: licenseToDelete.name }) : ''}
        confirmText={t('licenses:delete.confirm')}
        cancelText={t('licenses:delete.cancel')}
        confirmColor="red"
        loading={deleteMutation.isPending}
      />
    </Paper>
  );
}