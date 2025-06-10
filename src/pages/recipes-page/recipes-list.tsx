import {
  ActionIcon,
  Badge,
  Button,
  Group,
  Menu,
  Pagination,
  ScrollArea,
  Table,
  Text,
  TextInput,
  UnstyledButton,
} from "@mantine/core";
import {
  IconArrowsSort,
  IconCopyCheck,
  IconDots,
  IconPlus,
  IconSearch,
  IconSortAscending,
  IconSortDescending,
  IconTrash,
} from "@tabler/icons-react";
import type { ColumnDef,SortingState } from "@tanstack/react-table";
import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { useCallback,useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

import { Icons } from "@/components/icons";
import { Can, useRBAC } from "@/lib/rbac";
import { getTaskTypeColor } from "@/lib/utils";
import type { Region } from "@/types/recipe";
import { useModelDetails } from "@/lib/queries/model";

import { useRecipes } from "../../lib/queries/recipe";
import type { RecipeResponse } from "../../lib/validator/recipe";

// Component to fetch and display model name
function ModelNameCell({ modelId }: { modelId: string }) {
  const { data: model, isLoading } = useModelDetails(modelId);
  
  if (isLoading) {
    return <Text size="sm" c="dimmed">Loading...</Text>;
  }
  
  return <Text size="sm">{model?.name || 'Unknown Model'}</Text>;
}

// Helper functions outside of component to prevent re-creation on each render

const getStatusColor = (status: string) => {
  switch (status) {
    case "active":
      return "green";
    case "inactive":
      return "yellow";
    case "error":
      return "red";
    default:
      return "gray";
  }
};

const getRegionCount = (regions: Region[]) => {
  if (!regions || regions.length === 0) return 0;
  return regions.length;
};

// Format date to relative time (same as model list)
const formatRelativeTime = (dateString: string | undefined) => {
  if (!dateString) return "";

  try {
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = Math.abs(now.getTime() - date.getTime());
    const diffMinutes = Math.floor(diffTime / (1000 * 60));
    const diffHours = Math.floor(diffTime / (1000 * 60 * 60));
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

    if (diffMinutes < 1) {
      return 'Just now';
    } else if (diffMinutes < 60) {
      return `${diffMinutes} minute${diffMinutes > 1 ? 's' : ''} ago`;
    } else if (diffHours < 24) {
      return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
    } else if (diffDays < 30) {
      return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
    } else {
      return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    }
  } catch {
    return dateString;
  }
};

export function RecipesList() {
  const { t } = useTranslation(["recipes", "common"]);
  const navigate = useNavigate();
  const { data: recipes = [] } = useRecipes();
  const [sorting, setSorting] = useState<SortingState>([]);
  const [globalFilter, setGlobalFilter] = useState("");
  const [pageIndex, setPageIndex] = useState(0);
  const { permissions } = useRBAC();

  // Memoized task type label function
  const getTaskTypeLabel = useCallback(
    (type: string) => {
      return t(`recipes:creation.taskType.types.${type}`);
    },
    [t]
  );

  const columns = useMemo<ColumnDef<RecipeResponse>[]>(
    () => [
      {
        accessorKey: "name",
        cell: (info) => {
          const name = info.getValue() as string;
          return (
            <Text fw={500} size="sm">
              {name}
            </Text>
          );
        },
        header: t("recipes:table.name"),
      },
      {
        accessorKey: "description",
        cell: () => {
          return <Text size="sm">—</Text>;
        },
        header: t("recipes:table.description"),
      },
      {
        accessorKey: "taskType",
        cell: (info) => {
          const taskType = info.getValue() as string;
          return (
            <Badge color={getTaskTypeColor(taskType)}>
              {getTaskTypeLabel(taskType)}
            </Badge>
          );
        },
        header: t("recipes:table.taskType"),
      },
      {
        accessorKey: "usage",
        cell: (info) => {
          const recipe = info.row.original;
          return (
            <Text size="sm">
              {recipe.activeUsedTasksCount} / {recipe.totalUsedTasksCount}
            </Text>
          );
        },
        header: t("recipes:table.usage"),
      },
      {
        accessorKey: "modelId",
        cell: (info) => <ModelNameCell modelId={info.getValue() as string} />,
        header: t("recipes:table.model"),
      },
      {
        accessorKey: "createdAt",
        cell: (info) => {
          const createdAt = info.getValue() as string;
          return (
            <Text size="sm" c="dimmed">
              {formatRelativeTime(createdAt)}
            </Text>
          );
        },
        header: t("recipes:table.created"),
      },
      {
        cell: (info) => {
          // Only show actions if user has create tasks or delete permissions
          const hasActionMenuPermissions = permissions.tasks.create || permissions.recipes.delete;
          
          if (!hasActionMenuPermissions) {
            return null;
          }

          return (
            <Menu position="bottom-end" shadow="md">
              <Menu.Target>
                <ActionIcon variant="subtle">
                  <IconDots size={16} />
                </ActionIcon>
              </Menu.Target>
              <Menu.Dropdown>
                <Can perform="create" on="tasks" yes={
                  <Menu.Item
                    leftSection={<IconCopyCheck size={16} />}
                    onClick={() =>
                      navigate(`/tasks/create?recipeId=${info.row.original.id}`)
                    }
                  >
                    {t("recipes:runTask")}
                  </Menu.Item>
                } />
                
                <Can perform="delete" on="recipes" yes={
                  <>
                    {permissions.tasks.create && <Menu.Divider />}
                    <Menu.Item leftSection={<IconTrash size={16} />} color="red">
                      {t("common:button.delete")}
                    </Menu.Item>
                  </>
                } />
              </Menu.Dropdown>
            </Menu>
          );
        },
        header: "",
        id: "actions",
      },
    ],
    [t, getTaskTypeLabel, navigate, permissions]
  );

  const table = useReactTable({
    columns,
    data: recipes,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    onGlobalFilterChange: setGlobalFilter,
    onSortingChange: setSorting,
    state: {
      globalFilter,
      pagination: {
        pageIndex,
        pageSize: 10,
      },
      sorting,
    },
  });

  const handlePageChange = useCallback((page: number) => {
    setPageIndex(page - 1);
  }, []);

  const handleFilterChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      setGlobalFilter(e.target.value);
    },
    []
  );

  return (
    <div>
      <Group justify="space-between" mb="md">
        <TextInput
          placeholder={t("recipes:table.search")}
          value={globalFilter}
          onChange={handleFilterChange}
          leftSection={<IconSearch size={16} />}
          w={300}
          radius="md"
          rightSection={
            globalFilter && (
              <ActionIcon
                size="sm"
                variant="subtle"
                onClick={() => setGlobalFilter("")}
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
        <Can perform="create" on="recipes" yes={
          <Button
            leftSection={<IconPlus size={16} />}
            onClick={() => navigate("/recipes/create")}
          >
            {t("recipes:create")}
          </Button>
        } />
      </Group>

      <ScrollArea>
        <Table highlightOnHover>
          <Table.Thead>
            {table.getHeaderGroups().map((headerGroup) => (
              <Table.Tr key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <Table.Th key={header.id}>
                    {header.isPlaceholder ? null : (
                      <UnstyledButton
                        onClick={header.column.getToggleSortingHandler()}
                        style={{ width: "100%" }}
                      >
                        <Group justify="space-between">
                          <Text fw={500} size="sm">
                            {flexRender(
                              header.column.columnDef.header,
                              header.getContext()
                            )}
                          </Text>
                          {header.column.getCanSort() && (
                            <Group>
                              {header.column.getIsSorted() === "asc" ? (
                                <IconSortAscending size={14} />
                              ) : header.column.getIsSorted() === "desc" ? (
                                <IconSortDescending size={14} />
                              ) : (
                                <IconArrowsSort
                                  size={14}
                                  style={{ opacity: 0.5 }}
                                />
                              )}
                            </Group>
                          )}
                        </Group>
                      </UnstyledButton>
                    )}
                  </Table.Th>
                ))}
              </Table.Tr>
            ))}
          </Table.Thead>
          <Table.Tbody>
            {table.getRowModel().rows.length > 0 ? (
              table.getRowModel().rows.map((row) => (
                <Table.Tr key={row.id}>
                  {row.getVisibleCells().map((cell) => (
                    <Table.Td key={cell.id}>
                      {flexRender(
                        cell.column.columnDef.cell,
                        cell.getContext()
                      )}
                    </Table.Td>
                  ))}
                </Table.Tr>
              ))
            ) : (
              <Table.Tr>
                <Table.Td
                  colSpan={columns.length}
                  style={{ textAlign: "center" }}
                >
                  <Text c="dimmed">{t("recipes:noRecipes")}</Text>
                </Table.Td>
              </Table.Tr>
            )}
          </Table.Tbody>
        </Table>
      </ScrollArea>

      {table.getPageCount() > 1 && (
        <Group justify="center" mt="md">
          <Pagination
            total={table.getPageCount()}
            value={pageIndex + 1}
            onChange={handlePageChange}
          />
        </Group>
      )}
    </div>
  );
}
