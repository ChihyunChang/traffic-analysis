import { ActionIcon, Badge, Button, FileButton, Group, Menu, Modal, Select, Stack, Text } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

import { Icons } from "@/components/icons";
import { PageLayout } from "@/components/page-layout/page-layout";
import { DataTable } from "@/components/ui";
import { confirmDelete } from "@/lib/confirmation";
import { useDeleteRecipe, useExportRecipe, useImportRecipe, useRecipes } from "@/lib/queries/recipe";
import { useRecipeStore } from "@/lib/store/recipe-store";
import { getTaskTypeColor, highlightSearchTerm } from "@/lib/utils";
import type { Recipe } from "@/types/recipe";

export function RecipesPage() {
  const { t } = useTranslation(["recipes", "common"]);
  const navigate = useNavigate();
  const { data: recipesData, isLoading } = useRecipes();
  const recipes = useRecipeStore((state) => state.recipes);
  const deleteRecipeMutation = useDeleteRecipe();
  const importRecipeMutation = useImportRecipe();
  const exportRecipeMutation = useExportRecipe();
  const resetRef = useRef<() => void>(null);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [selectedRecipeId, setSelectedRecipeId] = useState<string | null>(null);
  
  // Use the query data if store is empty
  const displayRecipes = recipes.length > 0 ? recipes : (recipesData || []);

  const handleCreateRecipe = () => {
    navigate("/recipes/create");
  };

  const handleFileSelect = (file: File | null) => {
    if (file) {
      setSelectedFile(file);
      setImportModalOpen(true);
    }
  };

  const handleConfirmImport = () => {
    if (selectedFile && selectedRecipeId) {
      importRecipeMutation.mutate(
        { recipeId: selectedRecipeId, file: selectedFile },
        {
          onSuccess: () => {
            setImportModalOpen(false);
            setSelectedFile(null);
            setSelectedRecipeId(null);
            resetRef.current?.();
          },
        }
      );
    }
  };

  const handleExportRecipe = (recipe: Recipe) => {
    exportRecipeMutation.mutate(recipe.id);
  };

  const handleViewDetails = (recipe: Recipe) => {
    navigate(`/recipes/${recipe.id}`);
  };

  const handleEditRecipe = (recipe: Recipe) => {
    navigate(`/recipes/${recipe.id}/edit`);
  };

  const handleDeleteRecipe = (recipe: Recipe) => {
    confirmDelete(recipe.name, t("recipes:common.recipe"), async () => {
      try {
        await deleteRecipeMutation.mutateAsync(recipe.id);
        notifications.show({
          color: "green",
          message: t("recipes:notifications.deleteSuccessMessage"),
          title: t("recipes:notifications.deleteSuccess"),
        });
      } catch {
        notifications.show({
          color: "red",
          message: t("recipes:notifications.deleteError"),
          title: t("common:error"),
        });
      }
    });
  };

  const columns = [
    {
      key: "name",
      label: t("recipes:table.name"),
      render: (recipe: Recipe, globalFilter?: string) => (
        <Text fw={500} size="sm">
          {globalFilter ? highlightSearchTerm(recipe.name, globalFilter) : recipe.name}
        </Text>
      ),
    },
    {
      key: "description",
      label: t("recipes:table.description"),
      render: (recipe: Recipe, globalFilter?: string) => (
        <Text size="sm" c="dimmed" lineClamp={1}>
          {globalFilter && recipe.description ? highlightSearchTerm(recipe.description, globalFilter) : (recipe.description || "—")}
        </Text>
      ),
    },
    {
      key: "taskType",
      label: t("recipes:table.taskType"),
      render: (recipe: Recipe) => (
        <Badge
          color={getTaskTypeColor(recipe.taskType)}
          variant="light"
          size="md"
        >
          {t(`recipes:taskTypes.${recipe.taskType}`)}
        </Badge>
      ),
      width: 140,
    },
    {
      key: "status",
      label: t("recipes:table.status"),
      render: (recipe: Recipe) => (
        <Badge
          variant="light"
          color={recipe.status === "active" ? "green" : "gray"}
          size="md"
        >
          {t(`recipes:status.${recipe.status}`)}
        </Badge>
      ),
      width: 100,
    },
    {
      key: "regions",
      label: t("recipes:table.regions"),
      render: (recipe: Recipe) => (
        <Text size="sm">{recipe.regions?.length || 0} {t("recipes:labels.regions")}</Text>
      ),
      width: 100,
    },
    {
      key: "modelId",
      label: t("recipes:table.model"),
      render: (recipe: Recipe) => (
        <Text size="sm">{recipe.modelName || recipe.modelId || "—"}</Text>
      ),
    },
    {
      key: "createdAt",
      label: t("recipes:table.createdAt"),
      render: (recipe: Recipe) => {
        if (!recipe.createdAt) return <Text size="sm">—</Text>;
        const date = new Date(recipe.createdAt);
        return <Text size="sm">{date.toLocaleDateString()}</Text>;
      },
      width: 120,
    },
  ];

  const actions = (recipe: Recipe) => (
    <Menu position="bottom-end" withArrow withinPortal>
      <Menu.Target>
        <ActionIcon variant="subtle" color="gray">
          <Icons.Dots size={16} />
        </ActionIcon>
      </Menu.Target>
      <Menu.Dropdown>
        <Menu.Item
          leftSection={<Icons.Eye size={16} />}
          onClick={() => handleViewDetails(recipe)}
        >
          {t("recipes:actions.viewDetails")}
        </Menu.Item>
        <Menu.Item
          leftSection={<Icons.Edit size={16} />}
          onClick={() => handleEditRecipe(recipe)}
        >
          {t("common:action.edit")}
        </Menu.Item>
        <Menu.Divider />
        <Menu.Item
          leftSection={<Icons.Download size={16} />}
          onClick={() => handleExportRecipe(recipe)}
        >
          {t("recipes:actions.export")}
        </Menu.Item>
        <Menu.Divider />
        <Menu.Item
          leftSection={<Icons.Trash size={16} />}
          color="red"
          onClick={() => handleDeleteRecipe(recipe)}
        >
          {t("common:action.delete")}
        </Menu.Item>
      </Menu.Dropdown>
    </Menu>
  );

  return (
    <PageLayout
      title={t("recipes:title")}
      description={t("recipes:description")}
      actions={
        <Group gap="sm">
          <FileButton
            resetRef={resetRef}
            onChange={handleFileSelect}
            accept="application/json,.json"
          >
            {(props) => (
              <Button
                {...props}
                variant="light"
                leftSection={<Icons.Upload size={16} />}
              >
                {t("recipes:import")}
              </Button>
            )}
          </FileButton>
          <Button
            leftSection={<Icons.Plus size={16} />}
            onClick={handleCreateRecipe}
            color="blue"
          >
            {t("recipes:create")}
          </Button>
        </Group>
      }
    >
      <Stack gap="lg">
        <DataTable
          data={displayRecipes}
          columns={columns}
          loading={isLoading}
          actions={actions}
          onRowClick={handleViewDetails}
          height={700}
          emptyMessage={t("recipes:noRecipes")}
          defaultSort={{ direction: "desc", key: "createdAt" }}
          showPagination={true}
          pageSize={10}
          enableGlobalFilter={true}
        />
      </Stack>

      {/* Import Recipe Modal */}
      <Modal
        opened={importModalOpen}
        onClose={() => {
          setImportModalOpen(false);
          setSelectedFile(null);
          setSelectedRecipeId(null);
        }}
        title={t("recipes:importModal.title")}
        size="md"
      >
        <Stack gap="md">
          <Text size="sm" c="dimmed">
            {t("recipes:importModal.description")}
          </Text>
          
          {selectedFile && (
            <Text size="sm">
              <Text span fw={500}>{t("recipes:importModal.selectedFile")}:</Text> {selectedFile.name}
            </Text>
          )}

          <Select
            label={t("recipes:importModal.selectRecipe")}
            placeholder={t("recipes:importModal.selectRecipePlaceholder")}
            data={displayRecipes.map((recipe) => ({
              value: recipe.id,
              label: recipe.name,
            }))}
            value={selectedRecipeId}
            onChange={setSelectedRecipeId}
            searchable
            required
          />

          <Group justify="flex-end" gap="sm">
            <Button
              variant="subtle"
              onClick={() => {
                setImportModalOpen(false);
                setSelectedFile(null);
                setSelectedRecipeId(null);
              }}
            >
              {t("common:button.cancel")}
            </Button>
            <Button
              onClick={handleConfirmImport}
              loading={importRecipeMutation.isPending}
              disabled={!selectedRecipeId}
            >
              {t("recipes:importModal.confirm")}
            </Button>
          </Group>
        </Stack>
      </Modal>
    </PageLayout>
  );
}
