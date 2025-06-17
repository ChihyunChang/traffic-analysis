import {
  ActionIcon,
  Badge,
  Box,
  Button,
  Center,
  Checkbox,
  Flex,
  Group,
  Loader,
  Paper,
  ScrollArea,
  Select,
  Stack,
  Table,
  Text,
  TextInput,
  Tooltip,
  Transition,
  useComputedColorScheme,
  useMantineTheme,
} from "@mantine/core";
import type {
  ColumnDef,
  RowData,
  RowSelectionState,
  SortingState,
  VisibilityState,
} from "@tanstack/react-table";
import {
  flexRender,
  getCoreRowModel,
  useReactTable,
} from "@tanstack/react-table";
import type { ReactNode } from "react";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import { Icons } from "@/components/icons";
import { highlightSearchTerm } from "@/lib/utils";

import type { PaginatedResponse } from "../../types/pagination";

export interface ServerDataTableColumn<T> {
  key: string;
  label: string;
  width?: number | string;
  render?: (item: T, searchTerm?: string) => ReactNode;
  sortable?: boolean;
}

interface ServerPaginatedDataTableProps<T> {
  data: PaginatedResponse<T>;
  columns: ServerDataTableColumn<T>[];
  loading?: boolean;
  onRowClick?: (item: T) => void;
  selectedRowId?: string | number;
  getRowId?: (item: T) => string | number;
  stickyHeader?: boolean;
  height?: number;
  actions?: (item: T) => ReactNode;
  emptyMessage?: string;
  showSelection?: boolean;
  selectedIds?: Set<string | number>;
  onSelectionChange?: (ids: Set<string | number>) => void;
  // Server-side pagination props
  currentPage: number;
  pageSize: number;
  searchTerm: string;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  onSearchChange: (term: string) => void;
  onSearchClear: () => void;
  // Sorting props
  ordering?: string;
  onSortingChange?: (field: string, direction?: 'asc' | 'desc') => void;
  // Filters component
  filters?: ReactNode;
}

export function ServerPaginatedDataTable<T extends RowData>({
  data,
  columns,
  loading = false,
  onRowClick,
  selectedRowId,
  getRowId = (item) => {
    const record = item as Record<string, unknown>;
    if ('id' in record && (typeof record.id === 'string' || typeof record.id === 'number')) {
      return record.id;
    }
    throw new Error('Item must have an id property');
  },
  stickyHeader = true,
  height = 600,
  actions,
  emptyMessage = "No data available",
  showSelection = false,
  selectedIds = new Set(),
  onSelectionChange,
  currentPage,
  pageSize,
  searchTerm,
  onPageChange,
  onPageSizeChange,
  onSearchChange,
  onSearchClear,
  ordering,
  onSortingChange,
  filters,
}: ServerPaginatedDataTableProps<T>) {
  const { t } = useTranslation('common');
  const theme = useMantineTheme();
  const computedColorScheme = useComputedColorScheme();
  const isDark = computedColorScheme === 'dark';

  // Table states
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
  const [searchInput, setSearchInput] = useState(searchTerm);

  // Update search input when prop changes
  useEffect(() => {
    setSearchInput(searchTerm);
  }, [searchTerm]);

  // Handle search submission
  const handleSearch = () => {
    onSearchChange(searchInput);
  };

  // Handle search clear
  const handleClearSearch = () => {
    setSearchInput("");
    onSearchClear();
  };

  // Handle Enter key press
  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleSearch();
    }
  };

  // Sync external selection with internal state
  useEffect(() => {
    if (showSelection && onSelectionChange) {
      const newRowSelection: RowSelectionState = {};
      data.results.forEach((item, index) => {
        const rowId = getRowId(item);
        if (selectedIds.has(rowId)) {
          newRowSelection[index] = true;
        }
      });
      setRowSelection(newRowSelection);
    }
  }, [selectedIds, data.results, getRowId, showSelection, onSelectionChange]);

  // Create TanStack table columns
  const tableColumns = useMemo<ColumnDef<T>[]>(() => {
    const cols: ColumnDef<T>[] = [];

    // Selection column
    if (showSelection) {
      cols.push({
        cell: ({ row }) => (
          <Center>
            <Checkbox
              checked={row.getIsSelected()}
              onChange={row.getToggleSelectedHandler()}
              onClick={(e) => e.stopPropagation()}
              styles={{
                input: {
                  "&:checked": {
                    backgroundColor: theme.colors.blue[6],
                    borderColor: theme.colors.blue[6],
                  },
                  border: `1.5px solid ${isDark ? theme.colors.dark?.[3] || theme.colors.gray[6] : theme.colors.gray[4]}`,
                  cursor: "pointer",
                },
              }}
            />
          </Center>
        ),
        enableHiding: false,
        enableSorting: false,
        header: ({ table }) => (
          <Center>
            <Checkbox
              checked={table.getIsAllRowsSelected()}
              indeterminate={table.getIsSomeRowsSelected()}
              onChange={table.getToggleAllRowsSelectedHandler()}
              styles={{
                input: {
                  "&:checked": {
                    backgroundColor: theme.colors.blue[6],
                    borderColor: theme.colors.blue[6],
                  },
                  border: `1.5px solid ${isDark ? theme.colors.dark?.[3] || theme.colors.gray[6] : theme.colors.gray[4]}`,
                  cursor: "pointer",
                },
              }}
            />
          </Center>
        ),
        id: "select",
        size: 48,
      });
    }

    // Data columns
    columns.forEach((column) => {
      cols.push({
        accessorKey: column.key,
        cell: ({ getValue, row }) => {
          // If there's a custom render function, use it with the search term
          if (column.render) {
            return column.render(row.original, searchTerm);
          }

          // Get the value using React Table's getValue() method
          const value = getValue();

          // If there's a search term and the value is a string, highlight matches
          if (searchTerm && typeof value === "string") {
            return (
              <div style={{ fontSize: "14px" }}>
                {highlightSearchTerm(value, searchTerm)}
              </div>
            );
          }

          // Otherwise return the value as-is
          return value;
        },
        enableHiding: true,
        enableSorting: column.sortable !== false,
        header: () => {
          const canSort = column.sortable !== false && onSortingChange;
          
          // Get current sort state from ordering prop
          const currentSortField = ordering?.startsWith('-') ? ordering.slice(1) : ordering;
          const currentDirection = ordering?.startsWith('-') ? 'desc' : 'asc';
          const isSorted = currentSortField === column.key;

          const handleSort = () => {
            if (!canSort || !onSortingChange) return;
            
            if (!isSorted) {
              // Not sorted, sort ascending
              onSortingChange(column.key, 'asc');
            } else if (currentDirection === 'asc') {
              // Currently ascending, sort descending
              onSortingChange(column.key, 'desc');
            } else {
              // Currently descending, clear sort
              onSortingChange(column.key, undefined);
            }
          };

          return (
            <Group
              gap={8}
              justify="apart"
              wrap="nowrap"
              align="center"
              style={{ cursor: canSort ? "pointer" : "default" }}
              onClick={handleSort}
            >
              <Text
                size="xs"
                fw={600}
                tt="uppercase"
                style={{
                  color: isDark ? theme.colors.gray[4] : theme.colors.gray[6],
                  fontSize: "11px",
                  letterSpacing: "0.05em",
                  lineHeight: "16px",
                }}
              >
                {column.label}
              </Text>
              {canSort && (
                <Box
                  style={{
                    alignItems: "center",
                    display: "flex",
                    flexDirection: "column",
                    gap: 2,
                    justifyContent: "center",
                  }}
                >
                  <Icons.ChevronUp
                    size={10}
                    style={{
                      color:
                        isSorted && currentDirection === "asc"
                          ? theme.colors.blue[6]
                          : isDark
                            ? theme.colors.gray[6]
                            : theme.colors.gray[5],
                      opacity: isSorted && currentDirection === "asc" ? 1 : 0.3,
                      transition: "all 0.2s ease",
                    }}
                  />
                  <Icons.ChevronDown
                    size={10}
                    style={{
                      color:
                        isSorted && currentDirection === "desc"
                          ? theme.colors.blue[6]
                          : isDark
                            ? theme.colors.gray[6]
                            : theme.colors.gray[5],
                      opacity: isSorted && currentDirection === "desc" ? 1 : 0.3,
                      transition: "all 0.2s ease",
                    }}
                  />
                </Box>
              )}
            </Group>
          );
        },
        id: column.key,
        size: column.width as number,
      });
    });

    // Actions column
    if (actions) {
      cols.push({
        cell: ({ row }) => actions(row.original),
        enableHiding: false,
        enableSorting: false,
        header: () => null,
        id: "actions",
        size: 80,
      });
    }

    return cols;
  }, [columns, actions, showSelection, isDark, theme, searchTerm]);

  // Calculate pagination info
  const totalPages = Math.ceil(data.count / pageSize);
  const hasNextPage = !!data.next;
  const hasPreviousPage = !!data.previous;
  const startIndex = (currentPage - 1) * pageSize + 1;
  const endIndex = Math.min(currentPage * pageSize, data.count);

  // Create table instance
  const table = useReactTable({
    columns: tableColumns,
    data: data.results,
    getCoreRowModel: getCoreRowModel(),
    // Server-side sorting
manualFiltering: true, 
    
manualPagination: true, 
    // Server-side pagination
manualSorting: true, 
    onColumnVisibilityChange: setColumnVisibility,
    
onRowSelectionChange: (updater) => {
      setRowSelection(updater);
      if (showSelection && onSelectionChange) {
        const newRowSelection =
          typeof updater === "function" ? updater(rowSelection) : updater;
        const selectedIndexes = Object.keys(newRowSelection)
          .filter((key) => newRowSelection[key])
          .map(Number);
        const newSelectedIds = new Set(
          selectedIndexes.map((index) => getRowId(data.results[index]))
        );
        onSelectionChange(newSelectedIds);
      }
    },
    
onSortingChange: setSorting,
    // Server-side filtering
pageCount: totalPages,
    state: {
      columnVisibility,
      pagination: {
        pageIndex: currentPage - 1,
        pageSize,
      },
      rowSelection,
      sorting,
    },
  });

  if (loading) {
    return (
      <Paper
        radius="lg"
        style={{
          background: isDark
            ? theme.colors.dark?.[7] || theme.colors.gray[8]
            : theme.white,
          border: `1px solid ${isDark ? theme.colors.dark?.[5] || theme.colors.gray[6] : theme.colors.gray[2]}`,
          height,
          overflow: "hidden",
        }}
      >
        <Center h="100%">
          <Stack align="center" gap="md">
            <Loader size="lg" variant="dots" />
            <Text size="sm" c="dimmed">
              {t('dataTable.loading')}
            </Text>
          </Stack>
        </Center>
      </Paper>
    );
  }

  return (
    <Paper
      radius="lg"
      style={{
        background: isDark
          ? theme.colors.dark?.[7] || theme.colors.gray[8]
          : theme.white,
        border: `1px solid ${isDark ? theme.colors.dark?.[5] || theme.colors.gray[6] : theme.colors.gray[2]}`,
        boxShadow: isDark
          ? "0 4px 6px -1px rgba(0, 0, 0, 0.3), 0 2px 4px -1px rgba(0, 0, 0, 0.2)"
          : "0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)",
        display: "flex",
        flexDirection: "column",
        height: height,
        overflow: "hidden",
      }}
    >
      {/* Fixed Header with Search */}
      <Box
        style={{
          background: isDark
            ? theme.colors.dark?.[6] || theme.colors.gray[7]
            : theme.colors.gray[0],
          borderBottom: `1px solid ${isDark ? theme.colors.dark?.[5] || theme.colors.gray[6] : theme.colors.gray[2]}`,
          flexShrink: 0,
          padding: "12px 20px",
        }}
      >
        <Flex justify="space-between" align="center" gap="md">
          {/* Filters on the left */}
          <Box style={{ flex: 1 }}>
            {filters}
          </Box>
          
          {/* Search on the right */}
          <Group gap={4}>
            <TextInput
              placeholder={t('form.searchPlaceholder')}
              leftSection={loading ? <Loader size={16} /> : <Icons.Search size={16} />}
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              onKeyPress={handleKeyPress}
              style={{ width: 280 }}
              size="sm"
              radius="md"
              disabled={loading}
              rightSection={
                searchInput && (
                  <ActionIcon
                    size="sm"
                    variant="subtle"
                    onClick={handleClearSearch}
                    style={{ cursor: "pointer" }}
                    radius="sm"
                    disabled={loading}
                  >
                    <Icons.X size={16} />
                  </ActionIcon>
                )
              }
              styles={{
                input: {
                  "&:focus": {
                    borderColor: theme.colors.blue[5],
                  },
                  backgroundColor: isDark
                    ? theme.colors.dark?.[7] || theme.colors.gray[8]
                    : theme.white,
                  border: `1px solid ${isDark ? theme.colors.dark?.[4] || theme.colors.gray[6] : theme.colors.gray[3]}`,
                  paddingRight: searchInput ? "36px" : undefined,
                },
              }}
            />
            <ActionIcon
              size={36}
              variant="filled"
              color="blue"
              onClick={handleSearch}
              disabled={!searchInput || loading}
              radius="md"
            >
              <Icons.Search size={18} />
            </ActionIcon>
          </Group>
        </Flex>
      </Box>

      {/* Scrollable Table Content */}
      <Box style={{ flex: 1, overflow: "hidden", position: "relative" }}>
        {/* Loading Overlay */}
        {loading && (
          <Box
            style={{
              alignItems: "center",
              backdropFilter: "blur(2px)",
              backgroundColor: isDark 
                ? "rgba(26, 27, 30, 0.8)" 
                : "rgba(255, 255, 255, 0.8)",
              bottom: 0,
              display: "flex",
              justifyContent: "center",
              left: 0,
              position: "absolute",
              right: 0,
              top: 0,
              zIndex: 10,
            }}
          >
            <Stack align="center" gap="sm">
              <Loader size="md" variant="dots" />
              <Text size="sm" c="dimmed">
                {t('dataTable.loading')}
              </Text>
            </Stack>
          </Box>
        )}
        <ScrollArea h="100%" offsetScrollbars type="hover">
          <Table
            verticalSpacing={0}
            stickyHeader={stickyHeader}
            style={{ minWidth: "100%" }}
            styles={{
              table: {
                borderCollapse: "collapse",
                fontSize: "14px",
              },
              tbody: {
                tr: {
                  "&:hover": {
                    backgroundColor: isDark
                      ? "rgba(255, 255, 255, 0.02)"
                      : theme.colors.gray[0],
                  },
                  "&:last-child": {
                    borderBottom: "none",
                  },
                  borderBottom: `1px solid ${isDark ? theme.colors.dark?.[5] || theme.colors.gray[6] : theme.colors.gray[1]}`,
                  transition: "all 0.15s ease",
                },
              },
              thead: {
                borderBottom: "none",
              },
            }}
          >
            <Table.Thead>
              {table.getHeaderGroups().map((headerGroup) => (
                <Table.Tr key={headerGroup.id}>
                  {headerGroup.headers.map((header) => (
                    <Table.Th
                      key={header.id}
                      style={{
                        background: isDark
                          ? theme.colors.dark?.[7] || theme.colors.gray[8]
                          : theme.white,
                        borderBottom: `2px solid ${isDark ? theme.colors.dark?.[5] || theme.colors.gray[6] : theme.colors.gray[2]}`,
                        fontWeight: 600,
                        padding: "14px 20px",
                        position: stickyHeader ? "sticky" : undefined,
                        top: stickyHeader ? 0 : undefined,
                        transition: "all 0.2s ease",
                        width: header.getSize(),
                        zIndex: stickyHeader ? 10 : undefined,
                      }}
                    >
                      {header.isPlaceholder
                        ? null
                        : flexRender(
                            header.column.columnDef.header,
                            header.getContext()
                          )}
                    </Table.Th>
                  ))}
                </Table.Tr>
              ))}
            </Table.Thead>
            <Table.Tbody>
              {table.getRowModel().rows.length === 0 ? (
                <Table.Tr>
                  <Table.Td
                    colSpan={table.getAllColumns().length}
                    style={{
                      color: isDark
                        ? theme.colors.gray[5]
                        : theme.colors.gray[6],
                      padding: "80px 20px",
                      textAlign: "center",
                    }}
                  >
                    <Stack align="center" gap="md">
                      <Icons.Database size={56} style={{ opacity: 0.3 }} />
                      <Box>
                        <Text size="lg" fw={500}>
                          {emptyMessage}
                        </Text>
                        {searchTerm && (
                          <>
                            <Text size="sm" c="dimmed" mt="xs">
                              No results found for "{searchTerm}"
                            </Text>
                            <Button
                              size="xs"
                              variant="light"
                              mt="md"
                              onClick={handleClearSearch}
                              leftSection={<Icons.X size={14} />}
                            >
                              Clear search
                            </Button>
                          </>
                        )}
                      </Box>
                    </Stack>
                  </Table.Td>
                </Table.Tr>
              ) : (
                table.getRowModel().rows.map((row) => {
                  const rowData = row.original;
                  const rowId = getRowId(rowData);
                  const isSelected =
                    selectedRowId === rowId || row.getIsSelected();

                  return (
                    <Transition
                      key={row.id}
                      mounted={true}
                      transition="fade"
                      duration={100}
                      timingFunction="ease"
                      enterDelay={0}
                    >
                      {(styles) => (
                        <Table.Tr
                          onClick={() => onRowClick?.(rowData)}
                          style={{
                            ...styles,
                            backgroundColor: isSelected
                              ? isDark
                                ? "rgba(59, 130, 246, 0.08)"
                                : "rgba(59, 130, 246, 0.04)"
                              : undefined,
                            cursor: onRowClick ? "pointer" : "default",
                            position: "relative",
                          }}
                        >
                          {isSelected && (
                            <Box
                              style={{
                                backgroundColor: theme.colors.blue[6],
                                bottom: 0,
                                left: 0,
                                position: "absolute",
                                top: 0,
                                width: 3,
                              }}
                            />
                          )}
                          {row.getVisibleCells().map((cell) => (
                            <Table.Td
                              key={cell.id}
                              style={{
                                color: isDark
                                  ? theme.colors.gray[3]
                                  : theme.colors.gray[7],
                                fontSize: "14px",
                                padding: "14px 20px",
                              }}
                              onClick={(e) => {
                                // Prevent row click when clicking on actions column
                                if (cell.column.id === "actions") {
                                  e.stopPropagation();
                                }
                              }}
                            >
                              {flexRender(
                                cell.column.columnDef.cell,
                                cell.getContext()
                              )}
                            </Table.Td>
                          ))}
                        </Table.Tr>
                      )}
                    </Transition>
                  );
                })
              )}
            </Table.Tbody>
          </Table>
        </ScrollArea>
      </Box>

      {/* Fixed Pagination Footer */}
      <Box
        style={{
          background: isDark
            ? theme.colors.dark?.[6] || theme.colors.gray[7]
            : theme.colors.gray[0],
          borderTop: `1px solid ${isDark ? theme.colors.dark?.[5] || theme.colors.gray[6] : theme.colors.gray[2]}`,
          flexShrink: 0,
          padding: "12px 20px",
        }}
      >
        <Flex justify="space-between" align="center" w="100%">
          <Box>
            {showSelection && table.getSelectedRowModel().rows.length > 0 && (
              <Badge
                variant="light"
                color="blue"
                leftSection={<Icons.Check size={12} />}
              >
                {table.getSelectedRowModel().rows.length} {t('dataTable.selected')}
              </Badge>
            )}
          </Box>

          <Flex align="center" gap="lg">
            <Group gap={4}>
              <Tooltip label={t('dataTable.first')}>
                <ActionIcon
                  onClick={() => onPageChange(1)}
                  disabled={!hasPreviousPage}
                  variant="default"
                  size="sm"
                >
                  <Icons.ChevronsLeft size={14} />
                </ActionIcon>
              </Tooltip>
              <Tooltip label={t('dataTable.previous')}>
                <ActionIcon
                  onClick={() => onPageChange(currentPage - 1)}
                  disabled={!hasPreviousPage}
                  variant="default"
                  size="sm"
                >
                  <Icons.ChevronLeft size={14} />
                </ActionIcon>
              </Tooltip>

              <Text
                size="sm"
                fw={500}
                px="sm"
                style={{ minWidth: 60, textAlign: "center" }}
              >
                {currentPage} / {totalPages}
              </Text>

              <Tooltip label={t('dataTable.next')}>
                <ActionIcon
                  onClick={() => onPageChange(currentPage + 1)}
                  disabled={!hasNextPage}
                  variant="default"
                  size="sm"
                >
                  <Icons.ChevronRight size={14} />
                </ActionIcon>
              </Tooltip>
              <Tooltip label={t('dataTable.last')}>
                <ActionIcon
                  onClick={() => onPageChange(totalPages)}
                  disabled={!hasNextPage}
                  variant="default"
                  size="sm"
                >
                  <Icons.ChevronsRight size={14} />
                </ActionIcon>
              </Tooltip>
            </Group>

            <Group gap="xs" align="center">
              <Select
                value={String(pageSize)}
                onChange={(value) => {
                  onPageSizeChange(Number(value!));
                }}
                data={[
                  { label: "10", value: "10" },
                  { label: "20", value: "20" },
                  { label: "50", value: "50" },
                  { label: "100", value: "100" },
                ]}
                size="xs"
                w={70}
                styles={{
                  input: {
                    "&:focus": {
                      borderColor: theme.colors.blue[6],
                    },
                    backgroundColor: isDark
                      ? theme.colors.dark?.[7] || theme.colors.gray[8]
                      : theme.white,
                    border: `1px solid ${isDark ? theme.colors.dark?.[4] || theme.colors.gray[6] : theme.colors.gray[3]}`,
                  },
                }}
              />
              <Text size="sm" c="dimmed">
                {t('pagination.per_page')}
              </Text>
            </Group>

            <Text size="sm" c="dimmed">
              {data.count === 0
                ? t('dataTable.noData')
                : t('pagination.showing', {
                    from: startIndex,
                    to: endIndex,
                    total: data.count,
                  })}
            </Text>
          </Flex>
        </Flex>
      </Box>
    </Paper>
  );
}