import {
  Button,
  Stack,
} from '@mantine/core';
import { IconPlus } from '@tabler/icons-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { ModelUploadDialog } from '@/components/model-config-editor';
import { PageLayout } from '@/components/page-layout/page-layout';
import { ConfirmationDialog } from '@/components/ui';
import { usePageTableHeight } from '@/lib/hooks';
import { useCreateModel, useDeleteModel, useModels, useUpdateModel } from '@/lib/queries/model';
import { Can } from '@/lib/rbac';
import type { Model as UIModel } from '@/lib/store/model-store';

import { ModelsTable } from '../../pages/models-page/models-table';

export function ModelsPage() {
  const [createModalOpened, setCreateModalOpened] = useState(false);
  const [editingModel, setEditingModel] = useState<UIModel | null>(null);
  const [modelToDelete, setModelToDelete] = useState<UIModel | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const { t } = useTranslation(['models', 'common']);
  
  // Dynamic table height calculation
  const { tableHeight } = usePageTableHeight();

  // Use real API queries
  const { data: models = [], isLoading } = useModels();
  const createModelMutation = useCreateModel();
  const updateModelMutation = useUpdateModel();
  const deleteModelMutation = useDeleteModel();

  const handleManualUpload = () => {
    // Open create model modal
    setEditingModel(null); // Clear any previous editing model
    setCreateModalOpened(true);
  };

  const handleEdit = (model: UIModel) => {
    setEditingModel(model);
    setCreateModalOpened(true);
  };

  const handleDeleteClick = (modelId: string) => {
    const model = models.find((m: UIModel) => m.id === modelId);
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
      <Stack gap="lg">
        {/* Models Table */}
        <ModelsTable
          models={models}
          isLoading={isLoading}
          onDelete={handleDeleteClick}
          onEdit={handleEdit}
          height={tableHeight}
        />
      </Stack>

      {/* Create/Edit Model Modal */}
      <ModelUploadDialog
        opened={createModalOpened}
        onClose={() => {
          setCreateModalOpened(false);
          // Clear states after a small delay to prevent flash
          setTimeout(() => {
            setEditingModel(null);
          }, 100);
        }}
        title={editingModel ? t('models:actions.editTitle') : t('models:actions.createTitle')}
        isEditMode={!!editingModel}
        initialConfig={
          editingModel
            ? {
                description: editingModel.description || '',
                fileName: editingModel.fileName,
                id: editingModel.id,
                kind: editingModel.model_kind,
                labels: editingModel.labels || [],
                name: editingModel.name,
              }
            : undefined
        }
        onModelConfigured={async (config, file) => {
          if (editingModel) {
            // Update existing model
            await updateModelMutation.mutateAsync({
              id: editingModel.id,
              labels: config.labels,
              name: config.name,
            });
          } else {
            // Create new model with file from upload dialog
            if (!file) {
              throw new Error('No file provided for model upload');
            }
            
            // Use the license selected in the form
            if (!config.licensesId) {
              throw new Error('License selection is required');
            }
            
            await createModelMutation.mutateAsync({
              file,
              kind: config.kind,
              labels: config.labels,
              licenses_id: config.licensesId,
              modelId: typeof config.id === 'number' ? config.id : undefined,
              name: config.name,
            });
          }

          // Reset state after successful operation
          setCreateModalOpened(false);
          setEditingModel(null);
        }}
      />

      {/* Delete Confirmation Dialog */}
      <ConfirmationDialog
        opened={showDeleteModal}
        onClose={() => {
          setShowDeleteModal(false);
          setModelToDelete(null);
        }}
        onConfirm={confirmDeleteModel}
        title={t('models:delete.title')}
        message={modelToDelete ? t('models:delete.message', { name: modelToDelete.name }) : ''}
        confirmText={t('models:details.delete.confirm')}
        cancelText={t('models:details.delete.cancel')}
        confirmColor="red"
      />
    </PageLayout>
  );
}
