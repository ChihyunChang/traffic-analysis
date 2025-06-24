import {
  Button,
} from '@mantine/core';
import { IconPlus } from '@tabler/icons-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { ModelUploadDialog } from '@/components/model-config-editor';
import { PageLayout } from '@/components/page-layout/page-layout';
import { ConfirmationDialog } from '@/components/ui';
import { ModelFilters } from '@/components/ui/filters';
import { usePagination } from '@/hooks/use-pagination';
import { usePageTableHeight } from '@/lib/hooks';
import { useCreateModel, useDeleteModel, useModelsPaginated, useUpdateModel } from '@/lib/queries/model';
import { Can } from '@/lib/rbac';
import type { Model as UIModel } from '@/lib/store/model-store';
import type { ModelConfig } from '@/lib/validator/model';

import { ModelsTablePaginated } from './models-table-paginated';

export function ModelsPagePaginated() {
  const [createModalOpened, setCreateModalOpened] = useState(false);
  const [editingModel, setEditingModel] = useState<UIModel | null>(null);
  const [modelToDelete, setModelToDelete] = useState<UIModel | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const { t } = useTranslation(['models', 'common']);
  
  // Dynamic table height calculation
  const { tableHeight } = usePageTableHeight();

  // Use pagination hook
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
  } = usePagination();

  // Use paginated models query
  const { data: modelsData, isLoading, refetch } = useModelsPaginated(queryParams);
  const createModelMutation = useCreateModel();
  const updateModelMutation = useUpdateModel();
  const deleteModelMutation = useDeleteModel();

  // Default empty data if loading
  const paginatedData = modelsData || {
    count: 0,
    next: null,
    previous: null,
    results: [],
  };

  const handleManualUpload = () => {
    // Open create model modal
    setEditingModel(null); // Clear any previous editing model
    setCreateModalOpened(true);
  };

  const handleEdit = (model: UIModel) => {
    setEditingModel(model);
    setCreateModalOpened(true);
  };

  const handleModelConfigured = async (config: ModelConfig, file?: File) => {
    try {
      if (file && !editingModel) {
        // New model creation
        await createModelMutation.mutateAsync({
          file,
          kind: config.kind,
          labels: config.labels,
          licenses_id: config.licensesId,
          modelId: config.modelId,
          name: config.name,
        });
        
        setCreateModalOpened(false);
        refetch();
      } else if (editingModel) {
        // Edit existing model - update name and labels
        await updateModelMutation.mutateAsync({
          id: editingModel.id,
          labels: config.labels,
          name: config.name,
        });
        
        setCreateModalOpened(false);
        setEditingModel(null);
        refetch();
      }
    } catch (error) {
      // Error is handled by the mutation
      console.error('Error creating/updating model:', error);
    }
  };

  const handleDeleteClick = (modelId: string) => {
    const model = paginatedData.results.find((m: UIModel) => m.id === modelId);
    if (model) {
      setModelToDelete(model);
      setShowDeleteModal(true);
    }
  };

  const confirmDeleteModel = async () => {
    if (modelToDelete) {
      try {
        await deleteModelMutation.mutateAsync(modelToDelete.id);
        setShowDeleteModal(false);
        setModelToDelete(null);
        refetch(); // Refresh data after deletion
      } catch {
        // Error is handled by the mutation
      }
    }
  };

  return (
    <PageLayout
      title={t('models:page.title')}
      description={t('models:page.description')}
      actions={
        <Can
          perform="create"
          on="models"
          yes={
            <Button
              leftSection={<IconPlus size={16} />}
              onClick={handleManualUpload}
              disabled={createModelMutation.isPending}
              color="blue"
            >
              {t('models:actions.create')}
            </Button>
          }
        />
      }
    >
      {/* Models Table with Server-side Pagination */}
      <ModelsTablePaginated
        data={paginatedData}
        isLoading={isLoading}
        onDelete={handleDeleteClick}
        onEdit={handleEdit}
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
        filters={
          <ModelFilters
            modelKind={getFilterValue('model_kind')}
            onModelKindChange={(value) => onFilterChange('model_kind', value)}
            loading={isLoading}
          />
        }
      />

      {/* Create/Edit Model Modal */}
      <ModelUploadDialog
        opened={createModalOpened}
        onClose={() => {
          setCreateModalOpened(false);
          setEditingModel(null);
          refetch(); // Refresh data after create/edit
        }}
        onModelConfigured={handleModelConfigured}
        isEditMode={!!editingModel}
        initialConfig={editingModel ? {
          description: editingModel.description || '',
          fileName: editingModel.fileName,
          id: editingModel.id,
          kind: editingModel.model_kind,
          labels: editingModel.labels || [],
          name: editingModel.name
        } : undefined}
      />

      {/* Delete Confirmation Modal */}
      <ConfirmationDialog
        opened={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        onConfirm={confirmDeleteModel}
        title={t('models:delete.title')}
        message={t('models:delete.message', {
          name: modelToDelete?.name || '',
        })}
        confirmText={t('common:action.delete')}
        confirmColor="red"
        loading={deleteModelMutation.isPending}
      />
    </PageLayout>
  );
}