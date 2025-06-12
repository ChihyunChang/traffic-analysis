import {
  Box,
  Button,
  rem,
  Stack,
  Text,
  useComputedColorScheme,
  useMantineTheme,
} from '@mantine/core';
import { Dropzone } from '@mantine/dropzone';
import { notifications } from '@mantine/notifications';
import { IconCloudUpload, IconPlus } from '@tabler/icons-react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { ModelUploadDialog } from '@/components/model-config-editor';
import { PageLayout } from '@/components/page-layout/page-layout';
import { ConfirmationDialog } from '@/components/ui';
import { useCreateModel, useDeleteModel, useModels, useUpdateModel } from '@/lib/queries/model';
import { Can } from '@/lib/rbac';
import type { Model as UIModel } from '@/lib/store/model-store';
import { getOverlayColor } from '@/lib/theme-utils';

import { ModelsTable } from '../../pages/models-page/models-table';

// Create custom styles for the full-page dropzone
const useStyles = () => {
  const theme = useMantineTheme();
  const computedColorScheme = useComputedColorScheme();
  const colorScheme = computedColorScheme;

  // Theme color utility function
  const getThemeColor = (colorPath: string): string => {
    // Parse the color path (e.g., "blue.5" -> theme.colors.blue[5])
    const [colorName, index] = colorPath.split('.');

    // Special handling for theme's other properties
    if (colorName === 'ui') {
      return theme.other?.ui?.[index] || colorPath;
    }

    if (colorName === 'backgrounds') {
      return theme.other?.backgrounds?.[index] || colorPath;
    }

    // Standard color from theme colors
    return theme.colors?.[colorName]?.[Number(index)] || colorPath;
  };

  return {
    container: {
      height: '100%',
      position: 'relative' as const,
    },
    dropzoneContent: {
      backgroundColor: colorScheme === 'dark' ? getThemeColor('gray.9') : 'white',
      border: `2px dashed ${colorScheme === 'dark' ? getThemeColor('gray.6') : getThemeColor('gray.3')}`,
      borderRadius: '12px',
      boxShadow: `0 8px 24px ${getThemeColor('ui.shadow')}`,
      padding: rem(40),
      textAlign: 'center' as const,
      transition: 'all 0.2s ease',
      width: rem(320),
    },
    fullPageDropzone: {
      alignItems: 'center',
      backgroundColor: getOverlayColor(theme, 'backdrop', colorScheme === 'dark'),
      bottom: 0,
      display: 'flex',
      justifyContent: 'center',
      left: 0,
      pointerEvents: 'all' as const,
      position: 'absolute' as const,
      right: 0,
      top: 0,
      zIndex: 999,
    },
    uploadIcon: {
      color: colorScheme === 'dark' ? getThemeColor('gray.5') : getThemeColor('gray.5'),
      height: rem(48),
      marginBottom: rem(12),
      width: rem(48),
    },
  };
};

export function ModelsPage() {
  const [createModalOpened, setCreateModalOpened] = useState(false);
  const [editingModel, setEditingModel] = useState<UIModel | null>(null);
  const [modelToDelete, setModelToDelete] = useState<UIModel | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const { t } = useTranslation(['models', 'common']);

  const styles = useStyles();
  const openRef = useRef<() => void>(null);
  const [isDragActive, setIsDragActive] = useState(false);
  const [uploadingFile, setUploadingFile] = useState<File | null>(null);

  // Use real API queries
  const { data: models = [], isLoading } = useModels();
  const createModelMutation = useCreateModel();
  const updateModelMutation = useUpdateModel();
  const deleteModelMutation = useDeleteModel();

  // Handle drag events on the entire page
  useEffect(() => {
    let dragCounter = 0;

    const handleDragEnter = (e: DragEvent) => {
      e.preventDefault();
      dragCounter++;

      if (dragCounter === 1 && e.dataTransfer?.types?.includes('Files')) {
        setIsDragActive(true);
      }
    };

    const handleDragLeave = (e: DragEvent) => {
      e.preventDefault();
      dragCounter--;

      if (dragCounter <= 0) {
        dragCounter = 0;
        setIsDragActive(false);
      }
    };

    const handleDragOver = (e: DragEvent) => {
      e.preventDefault();
    };

    const handleDrop = (e: DragEvent) => {
      e.preventDefault();
      dragCounter = 0;
      setIsDragActive(false);
    };

    document.addEventListener('dragenter', handleDragEnter);
    document.addEventListener('dragleave', handleDragLeave);
    document.addEventListener('dragover', handleDragOver);
    document.addEventListener('drop', handleDrop);

    return () => {
      document.removeEventListener('dragenter', handleDragEnter);
      document.removeEventListener('dragleave', handleDragLeave);
      document.removeEventListener('dragover', handleDragOver);
      document.removeEventListener('drop', handleDrop);
    };
  }, []);

  const handleManualUpload = () => {
    // Instead of opening dropzone, open create model modal
    setEditingModel(null); // Clear any previous editing model
    setUploadingFile(null); // Clear any previous file
    // Small delay to ensure state is synchronized
    setTimeout(() => {
      setCreateModalOpened(true);
    }, 10);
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
      <Box style={styles.container}>
        {/* Hidden Dropzone for file handling */}
        <Dropzone
          openRef={openRef}
          onDrop={(files) => {
            setIsDragActive(false);
            if (files.length > 0) {
              setUploadingFile(files[0]);
              setCreateModalOpened(true);
            }
          }}
          onReject={() => {
            setIsDragActive(false);
            notifications.show({
              color: 'red',
              message: t('models:upload.invalidFileType'),
              title: t('models:upload.uploadFailed'),
            });
          }}
          style={{ display: 'none' }}
          maxSize={500 * 1024 * 1024}
          accept={{
            'application/octet-stream': ['.pt', '.pth', '.bin', '.onnx', '.tflite'],
            'application/x-zip-compressed': ['.zip'],
            'application/zip': ['.zip', '.onnx'],
          }}
          disabled={createModelMutation.isPending}
        />

        {/* Full-page dropzone overlay */}
        {isDragActive && (
          <Dropzone
            onDrop={(files) => {
              setIsDragActive(false);
              if (files.length > 0) {
                setUploadingFile(files[0]);
                setCreateModalOpened(true);
              }
            }}
            onReject={() => {
              setIsDragActive(false);
              notifications.show({
                color: 'red',
                message: t('models:upload.invalidFileType'),
                title: t('models:upload.uploadFailed'),
              });
            }}
            multiple={false}
            maxSize={500 * 1024 * 1024}
            accept={{
              'application/octet-stream': ['.pt', '.pth', '.bin', '.onnx', '.tflite'],
              'application/x-zip-compressed': ['.zip'],
              'application/zip': ['.zip', '.onnx'],
            }}
            style={styles.fullPageDropzone}
          >
            <div style={styles.dropzoneContent}>
              <IconCloudUpload style={styles.uploadIcon} stroke={1.5} />
              <Stack align="center" gap={10} mt="md">
                <Text size="xl" fw={700}>
                  {t('models:upload.dropzone_text')}
                </Text>
                <Text size="sm" c="dimmed">
                  {t('models:upload.dropzone_hint')}
                </Text>
                <Text size="xs" c="dimmed" mt="xs">
                  {t('models:upload.supported_formats', {
                    formats: '.pt, .pth, .onnx, .bin, .tflite, .zip',
                  })}
                </Text>
              </Stack>
            </div>
          </Dropzone>
        )}

        <Stack gap="lg">
          {/* Models Table */}
          <ModelsTable
            models={models}
            isLoading={isLoading}
            onDelete={handleDeleteClick}
            onEdit={handleEdit}
          />
        </Stack>
      </Box>

      {/* Create/Edit Model Modal */}
      <ModelUploadDialog
        opened={createModalOpened}
        onClose={() => {
          setCreateModalOpened(false);
          // Clear states after a small delay to prevent flash
          setTimeout(() => {
            setEditingModel(null);
            setUploadingFile(null);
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
                kind: editingModel.kind || editingModel.task || editingModel.type,
                labels: editingModel.labels || [],
                name: editingModel.name,
              }
            : undefined
        }
        initialFile={uploadingFile}
        onModelConfigured={async (config, fileName) => {
          try {
            if (editingModel) {
              // Update existing model
              await updateModelMutation.mutateAsync({
                id: editingModel.id,
                labels: config.labels,
                name: config.name,
              });
            } else if (uploadingFile || fileName) {
              // Create new model
              const file = uploadingFile || new File([], fileName || 'model.zip');
              await createModelMutation.mutateAsync({
                file,
                kind: config.kind,
                labels: config.labels,
                modelId: typeof config.id === 'number' ? config.id : undefined,
                name: config.name,
              });
            }

            setCreateModalOpened(false);
            setEditingModel(null);
            setUploadingFile(null);
          } catch {
            // Error is handled by the mutations
          }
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
