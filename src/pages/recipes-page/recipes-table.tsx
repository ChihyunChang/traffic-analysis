import {
  ActionIcon,
  Badge,
  Box,
  Group,
  Input,
  Menu,
  Pagination,
  Paper,
  Select,
  Table,
  Text,
  Tooltip,
  useComputedColorScheme,
  useMantineTheme,
} from "@mantine/core";
import type { ColumnDef,PaginationState, SortingState } from "@tanstack/react-table";
import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { useMemo,useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

import { TASK_TYPE_TRANSLATION_KEYS } from "@/lib/constants/task-types";
import { formatRelativeTime, formatTableTimestamp } from "@/lib/display-utils";
import { useModelDetails } from "@/lib/queries/model";
import { Can, useRBAC } from "@/lib/rbac";
import { getTaskTypeColor, highlightSearchTerm } from "@/lib/utils";

import { Icons } from "../../components/icons";
import { TableLoading } from "../../components/ui";
import type { RecipeResponse } from "../../lib/validator/recipe";

interface RecipesTableProps {
  recipes: RecipeResponse[];
  isLoading: boolean;
  onDelete?: (id: string) => void;
}

// Component to fetch and display model name
function ModelNameCell({ modelId }: { modelId: string }) {
  const { data: model, isLoading } = useModelDetails(modelId);
  
  if (isLoading) {
    return <Text size="sm" c="dimmed">Loading...</Text>;
  }
  
  return (
    <Box>
      <Text size="sm" fw={500}>
        {model?.name || 'Unknown Model'}
      </Text>
      {model?.id && (
        <Text size="xs" c="dimmed" mt={2}>
          ID: {model.id}
        </Text>
      )}
    </Box>
  );
}

export function RecipesTable({
  recipes,
  isLoading,
  onDelete,
}: RecipesTableProps) {
  const { t, i18n } = useTranslation(["recipes", "common"]);
  const navigate = useNavigate();
  const theme = useMantineTheme();
  const computedColorScheme = useComputedColorScheme();
  const isDark = computedColorScheme === 'dark';
  const { permissions } = useRBAC();
  const [sorting, setSorting] = useState<SortingState>([
    { desc: true, id: "createdAt" },
  ]);
  const [globalFilter, setGlobalFilter] = useState("");
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  });


  // Get task type label
  const getTaskTypeLabel = (type: string) => {
    const translationKey = TASK_TYPE_TRANSLATION_KEYS[type as keyof typeof TASK_TYPE_TRANSLATION_KEYS];
    return translationKey ? t(translationKey) : type;
  };

  // Get badge color based on status
  // const getStatusColor = (status: string) => {
  //   switch (status) {
  //     case "active":
  //       return "green";
  //     case "inactive":
  //       return "yellow";
  //     case "error":
  //       return "red";
  //     default:
  //       return "gray";
  //   }
  // };

  // Get region count
  // const getRegionCount = (regions: Region[]) => {
  //   if (!regions || regions.length === 0) return 0;
  //   return regions.length;
  // };


  const columns = useMemo<ColumnDef<RecipeResponse>[]>(
    () => [
      {
        accessorKey: "name",
        cell: (info) => {
          const name = info.getValue() as string;
          const id = info.row.original.id;
          return (
            <Box>
              <Text fw={500}>
                {globalFilter ? highlightSearchTerm(name, globalFilter, { isDark, theme }) : name}
              </Text>
              <Text size="xs" c="dimmed">
                ID: {globalFilter ? highlightSearchTerm(id, globalFilter, { isDark, theme }) : id}
              </Text>
            </Box>
          );
        },
        header: t("recipes:table.name"),
      },
      {
        accessorKey: "taskType",
        cell: (info) => (
          <Badge color={getTaskTypeColor(info.getValue() as string)} variant="light">
            {getTaskTypeLabel(info.getValue() as string)}
          </Badge>
        ),
        header: t("recipes:table.taskType"),
      },
      {
        accessorKey: "modelId",
        cell: (info) => <ModelNameCell modelId={info.getValue() as string} />,
        header: t("recipes:table.model"),
      },
      {
        accessorKey: "usage",
        cell: (info) => {
          const recipe = info.row.original;
          return (
            <Text size="sm">
              {recipe.totalUsedTasksCount} / {recipe.activeUsedTasksCount}
            </Text>
          );
        },
        header: t("recipes:table.usage"),
      },
      {
        accessorKey: "createdBy",
        cell: (info) => {
          const creator = info.getValue() as { id: string; username: string } | undefined;
          return <Text size="sm">{creator?.username || 'Unknown'}</Text>;
        },
        header: t("recipes:table.creator"),
      },
      {
        accessorKey: "createdAt",
        cell: (info) => {
          const createdAt = info.getValue() as string;
          const locale = i18n.language === 'zh-TW' ? 'zh-TW' : 'en-US';
          const relativeTime = formatRelativeTime(createdAt, locale);
          const absoluteTime = formatTableTimestamp(createdAt, true, locale);

          return (
            <Tooltip label={absoluteTime} withArrow>
              <Text size="sm" c="dimmed">
                {relativeTime}
              </Text>
            </Tooltip>
          );
        },
        header: t("recipes:table.created"),
        sortable: true,
        width: 140,
      },
      {
        accessorKey: "updatedAt",
        cell: (info) => {
          const updatedAt = info.getValue() as string;
          if (!updatedAt) {
            return (
              <Text size="sm" c="dimmed">
                —
              </Text>
            );
          }
          const locale = i18n.language === 'zh-TW' ? 'zh-TW' : 'en-US';
          const relativeTime = formatRelativeTime(updatedAt, locale);
          const absoluteTime = formatTableTimestamp(updatedAt, true, locale);

          return (
            <Tooltip label={absoluteTime} withArrow>
              <Text size="sm" c="dimmed">
                {relativeTime}
              </Text>
            </Tooltip>
          );
        },
        header: t("recipes:table.updated"),
        sortable: true,
        width: 140,
      },
      {
        accessorKey: "id",
        cell: (info) => {
          // Only show actions if user has create tasks or delete permissions
          const hasActionMenuPermissions = permissions.tasks.create || permissions.recipes.delete;
          
          if (!hasActionMenuPermissions) {
            return null;
          }

          return (
            <Group gap={4} justify="flex-end" style={{ flexWrap: "nowrap" }}>
              <Menu position="bottom-end" withArrow withinPortal>
                <Menu.Target>
                  <ActionIcon>
                    <Icons.Dots size={16} />
                  </ActionIcon>
                </Menu.Target>
                <Menu.Dropdown>
                  <Can perform="create" on="tasks" yes={
                    <Menu.Item
                      leftSection={<Icons.CopyCheck size={14} />}
                      onClick={() =>
                        navigate(`/tasks/create?recipeId=${info.getValue()}`)
                      }
                    >
                      {t("recipes:runTask")}
                    </Menu.Item>
                  } />
                  
                  <Can perform="delete" on="recipes" yes={
                    <>
                      {permissions.tasks.create && <Menu.Divider />}
                      <Menu.Item
                        leftSection={<Icons.Trash size={14} />}
                        color="red"
                        onClick={() => onDelete?.(info.getValue() as string)}
                      >
                        {t("common:button.delete")}
                      </Menu.Item>
                    </>
                  } />
                </Menu.Dropdown>
              </Menu>
            </Group>
          );
        },
        header: "",
      },
    ],
    [t, getTaskTypeLabel, navigate, onDelete, globalFilter, theme, isDark, formatRelativeTime, permissions]
  );

  const table = useReactTable({
    columns,
    data: recipes,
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
        title={t("recipes:table.title")}
        rows={5}
        columns={5}
        withPagination={true}
        withSearch={true}
        withActions={true}
      />
    );
  }

  // Show empty state
  if (recipes.length === 0) {
    return (
      <TableLoading
        title={t("recipes:table.title")}
        noData={true}
        noDataMessage={t("recipes:noRecipes")}
        emptyIcon={<Icons.Recipe size={48} opacity={0.7} />}
      />
    );
  }

  // Show table with data
  return (
    <Paper withBorder p="md">
      <Group justify="flex-end" mb="md">
        <Input
          placeholder={t("common:action.search")}
          value={globalFilter ?? ""}
          onChange={(e) => setGlobalFilter(e.target.value)}
          leftSection={<Icons.Search size={16} />}
          style={{ maxWidth: 300 }}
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
                    cursor: header.column.getCanSort() ? "pointer" : "default",
                    width: header.id === "id" ? 120 : "auto",
                  }}
                >
                  <Group justify="space-between" style={{ flexWrap: "nowrap" }}>
                    {flexRender(
                      header.column.columnDef.header,
                      header.getContext()
                    )}
                    {header.column.getCanSort() && (
                      <Box style={{ display: "inline-block", width: 16 }}>
                        {header.column.getIsSorted() === "asc" ? (
                          <Icons.ArrowUp size={12} />
                        ) : header.column.getIsSorted() === "desc" ? (
                          <Icons.ArrowDown size={12} />
                        ) : (
                          <Icons.Sort size={12} style={{ opacity: 0.5 }} />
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
            <Table.Tr key={row.id}>
              {row.getVisibleCells().map((cell) => (
                <Table.Td key={cell.id}>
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
            {t("common:pagination.showing")}{" "}
            {table.getState().pagination.pageIndex *
              table.getState().pagination.pageSize +
              1}{" "}
            -{" "}
            {Math.min(
              (table.getState().pagination.pageIndex + 1) *
                table.getState().pagination.pageSize,
              table.getFilteredRowModel().rows.length
            )}{" "}
            {t("common:pagination.of")}{" "}
            {table.getFilteredRowModel().rows.length}
          </Text>
          <Select
            size="xs"
            value={String(table.getState().pagination.pageSize)}
            onChange={(value) => table.setPageSize(Number(value))}
            data={["5", "10", "20", "30", "40", "50"].map((pageSize) => ({
              label: `${pageSize} ${t("common:pagination.per_page")}`,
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
    </Paper>
  );
}
