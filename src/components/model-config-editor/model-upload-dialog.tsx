import {
  Alert,
  Badge,
  Box,
  Button,
  Group,
  List,
  Modal,
  Paper,
  Progress,
  ScrollArea,
  Stack,
  Text,
  Title,
  useComputedColorScheme,
  useMantineTheme,
} from '@mantine/core';
import { Dropzone, type FileRejection } from '@mantine/dropzone';
import { IconAlertTriangle, IconCheck, IconFileZip, IconUpload, IconX } from '@tabler/icons-react';
import { useCallback, useEffect, useState } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { ModelParser } from '@/lib/model-parser';
import type { ModelConfig } from '@/lib/validator/model';

import { ModelConfigEditor } from './model-config-editor';

interface ModelUploadDialogProps {
  opened: boolean;
  onClose: () => void;
  onModelConfigured?: (config: ModelConfig, fileName?: string) => void;
  title?: string;
  isEditMode?: boolean;
  initialConfig?: ModelConfig;
  initialFile?: File | null;
}

// Form validation schema
interface ModelFormData {
  name: string;
  kind: string;
  description: string;
  labels: ModelConfig['labels'];
  fileName?: string;
  id?: number | string;
}

// Convert ModelConfig to form data
const configToFormData = (config: ModelConfig | null): ModelFormData => {
  if (!config) {
    return {
      description: '',
      kind: '',
      labels: [],
      name: '',
    };
  }
  return {
    description: config.description || '',
    fileName: config.fileName,
    id: config.id,
    kind: config.kind || '',
    labels: config.labels || [],
    name: config.name && config.id ? `${config.name} ${config.id}` : config.name || (config.id ? `Model ${config.id}` : ''),
  };
};

// Convert form data to ModelConfig
const formDataToConfig = (data: ModelFormData): ModelConfig => {
  return {
    description: data.description,
    fileName: data.fileName,
    id: data.id,
    kind: data.kind,
    labels: data.labels,
    name: data.name,
  };
};

export function ModelUploadDialog({
  opened,
  onClose,
  onModelConfigured,
  title,
  isEditMode = false,
  initialConfig,
  initialFile,
}: ModelUploadDialogProps) {
  const { t } = useTranslation('models');
  const theme = useMantineTheme();
  const computedColorScheme = useComputedColorScheme();
  const isDark = computedColorScheme === 'dark';

  // UI state - separate from form state
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [hasUploadedFile, setHasUploadedFile] = useState(false);

  // React Hook Form setup
  const methods = useForm<ModelFormData>({
    defaultValues: configToFormData(isEditMode && initialConfig ? initialConfig : null),
    mode: 'onBlur',
  });

  const {
    handleSubmit,
    formState: { isSubmitting, isSubmitted },
    getValues,
    reset,
    watch,
  } = methods;

  // Watch all form fields for real-time updates
  const formData = watch();

  const surfaceBg = isDark ? theme.colors.dark?.[6] || theme.colors.gray[7] : theme.colors.gray[0];

  // Determine if we should show upload screen
  // Only show upload screen if we're in create mode, haven't uploaded a file, and modal is actually open
  const shouldShowUploadScreen = opened && !isEditMode && !hasUploadedFile;

  const handleFileUpload = useCallback(
    async (files: File[]) => {
      const file = files[0];
      if (!file) return;

      setIsUploading(true);
      setUploadProgress(0);
      setUploadError(null);

      // Handle upload with progress simulation
      let progressInterval: number | null = null;

      try {
        // Simulate upload progress
        progressInterval = window.setInterval(() => {
          setUploadProgress((prev) => {
            if (prev >= 80) {
              if (progressInterval) clearInterval(progressInterval);
              return 80;
            }
            return prev + 10;
          });
        }, 100);

        // Parse the model file
        const result = await ModelParser.parseModelZip(file);

        if (progressInterval) {
          clearInterval(progressInterval);
        }

        if (result.success && result.config) {
          setUploadProgress(100);

          // Update form with parsed config
          const formData = configToFormData(result.config);
          formData.fileName = file.name;

          // Reset form with new data
          reset(formData);
          setHasUploadedFile(true);

          // Clear progress after success
          setTimeout(() => {
            setUploadProgress(0);
            setIsUploading(false);
          }, 500);
        } else {
          // On error, don't show 100% progress
          setUploadProgress(0);
          setIsUploading(false);
          setUploadError(result.error || 'uploadError');
        }
      } catch (err) {
        if (progressInterval) {
          clearInterval(progressInterval);
        }
        setUploadProgress(0);
        setIsUploading(false);
        setUploadError(err instanceof Error ? err.message : t('upload.uploadError'));
      }
    },
    [reset, t]
  );

  const handleFileReject = useCallback(
    (rejectedFiles: FileRejection[]) => {
      if (rejectedFiles.length > 0) {
        const file = rejectedFiles[0];
        const errors = file.errors || [];
        if (errors.length > 0) {
          const errorMessages = errors.map((error) => error.message).join(', ');
          setUploadError(`File rejected: ${errorMessages}`);
        } else {
          setUploadError(t('upload.invalidFileType'));
        }
      }
    },
    [t]
  );

  // Reset form when modal opens/closes
  useEffect(() => {
    if (opened) {
      if (isEditMode && initialConfig) {
        // Edit mode: immediately set up the configuration
        reset(configToFormData(initialConfig));
        setHasUploadedFile(true);
        setUploadError(null);
        setUploadProgress(0);
        setIsUploading(false);
      } else if (!isEditMode && initialFile) {
        // Create mode with initial file: process it
        handleFileUpload([initialFile]);
      } else if (!isEditMode) {
        // Create mode without file: ensure clean state
        reset(configToFormData(null));
        setHasUploadedFile(false);
        setUploadError(null);
        setUploadProgress(0);
        setIsUploading(false);
      }
    }
  }, [opened, isEditMode, initialConfig, initialFile, reset, handleFileUpload]);

  const handleClose = useCallback(() => {
    // Call onClose first to start closing the modal
    onClose();
    
    // Reset state after a short delay to prevent flash
    setTimeout(() => {
      if (!opened) { // Only reset if modal is actually closed
        reset(configToFormData(null));
        setUploadError(null);
        setUploadProgress(0);
        setIsUploading(false);
        setHasUploadedFile(false);
      }
    }, 200); // Slightly longer delay to ensure modal transition is complete
  }, [onClose, reset, opened]);

  const onSubmit = handleSubmit(async (data: ModelFormData) => {
    try {
      const config = formDataToConfig(data);
      // Convert id to modelId for parent component compatibility
      const configWithModelId = {
        ...config,
        modelId: typeof config.id === 'number' ? config.id : undefined,
      };
      if (onModelConfigured) {
        onModelConfigured(configWithModelId as ModelConfig, data.fileName);
        handleClose();
      }
    } catch {
      // Error is handled by parent component
    }
  });

  // Helper to validate the form
  const validateForm = (): Record<string, string> => {
    const errors: Record<string, string> = {};
    const data = getValues();

    // Validate model name
    if (!data.name || data.name.trim().length === 0) {
      errors.name = t('validation.nameRequired');
    } else if (data.name.length > 100) {
      errors.name = t('validation.nameTooLong');
    }

    // Validate kind
    if (!data.kind || data.kind.trim().length === 0) {
      errors.kind = t('validation.kindRequired');
    }

    // Validate labels
    if (!data.labels || data.labels.length === 0) {
      errors.labels = t('validation.labelsRequired');
    } else {
      // Validate individual labels
      for (let i = 0; i < data.labels.length; i++) {
        const label = data.labels[i];
        if (!label.name || label.name.trim().length === 0) {
          errors.labels = t('validation.labelNameRequired', { index: i + 1 });
          break;
        }
        if (!label.color || !/^#[0-9A-F]{6}$/i.test(label.color)) {
          errors.labels = t('validation.labelColorInvalid', { index: i + 1 });
          break;
        }
        if (label.confidence < 0 || label.confidence > 1) {
          errors.labels = t('validation.labelConfidenceInvalid', { index: i + 1 });
          break;
        }
        if (label.widthThreshold < 0 || label.heightThreshold < 0 || label.areaThreshold < 0) {
          errors.labels = t('validation.labelThresholdInvalid', { index: i + 1 });
          break;
        }
      }

      // Check for duplicate label names
      if (!errors.labels) {
        const labelNames = data.labels.map((l) => l.name.toLowerCase());
        const duplicates = labelNames.filter((name, index) => labelNames.indexOf(name) !== index);
        if (duplicates.length > 0) {
          errors.labels = t('validation.duplicateLabelNames');
        }
      }
    }

    // Validate description
    if (data.description && data.description.length > 500) {
      errors.description = t('validation.descriptionTooLong');
    }

    return errors;
  };

  // Get validation errors for display
  const validationErrors = isSubmitted ? validateForm() : {};

  return (
    <Modal
      opened={opened}
      onClose={handleClose}
      title={
        <Text size="xl" fw={700}>
          {title || t('upload.uploadAndConfigure')}
        </Text>
      }
      size="xl"
      centered
      overlayProps={{
        backgroundOpacity: 0.5,
        blur: 3,
      }}
      withinPortal
      styles={{
        body: {
          overflow: 'visible',
        },
        content: {
          backgroundColor: isDark ? theme.colors.dark?.[7] || theme.colors.gray[8] : theme.white,
          border: `1px solid ${isDark ? theme.colors.dark?.[4] || theme.colors.gray[6] : theme.colors.gray[3]}`,
          overflow: 'visible',
        },
        header: {
          backgroundColor: isDark ? theme.colors.dark?.[7] || theme.colors.gray[8] : theme.white,
          borderBottom: `1px solid ${isDark ? theme.colors.dark?.[4] || theme.colors.gray[6] : theme.colors.gray[3]}`,
        },
      }}
    >
      <ScrollArea.Autosize mah={660}>
        <Stack gap="lg">
          {shouldShowUploadScreen ? (
            <>
              {/* Upload Section - Dropzone */}
              <Paper
                p={0}
                radius="lg"
                withBorder
                style={{ marginTop: theme.spacing.md, overflow: 'hidden' }}
              >
                <Dropzone
                  onDrop={handleFileUpload}
                  onReject={handleFileReject}
                  maxSize={100 * 1024 * 1024} // 100MB
                  accept={{
                    'application/x-zip-compressed': ['.zip'],
                    'application/zip': ['.zip'],
                  }}
                  disabled={isUploading}
                  styles={{
                    inner: {
                      pointerEvents: 'all',
                    },
                    root: {
                      '&:hover': {
                        '& .dropzone-icon': {
                          backgroundColor: theme.colors.blue[6],
                          transform: 'scale(1.05)',
                        },
                        '& .dropzone-icon svg': {
                          color: theme.white,
                        },
                        backgroundColor: isDark
                          ? theme.colors.dark?.[5] || theme.colors.gray[6]
                          : theme.colors.blue[0],
                        borderColor: theme.colors.blue[6],
                      },
                      backgroundColor: surfaceBg,
                      border: 'none',
                      borderRadius: 0,
                      cursor: isUploading ? 'not-allowed' : 'pointer',
                      minHeight: 240,
                      opacity: isUploading ? 0.7 : 1,
                      padding: `${theme.spacing.xl} ${theme.spacing.lg}`,
                      textAlign: 'center',
                      transition: 'all 0.2s ease',
                    },
                  }}
                >
                  <Stack gap="xl" align="center" justify="center" style={{ minHeight: 180 }}>
                    <Box
                      className="dropzone-icon"
                      style={{
                        alignItems: 'center',
                        backgroundColor: isDark
                          ? theme.colors.dark?.[4] || theme.colors.gray[6]
                          : theme.colors.gray[2],
                        borderRadius: '50%',
                        display: 'flex',
                        height: 80,
                        justifyContent: 'center',
                        transition: 'all 0.2s ease',
                        width: 80,
                      }}
                    >
                      <IconFileZip size={40} color={theme.colors.gray[6]} />
                    </Box>

                    <Stack gap="xs" align="center">
                      <Title order={3} fw={600}>
                        {t('upload.title')}
                      </Title>
                      <Text size="md" c="dimmed">
                        {t('upload.dropzone_text')}
                      </Text>
                      <Text size="sm" c="dimmed" style={{ opacity: 0.7 }}>
                        {t('upload.dropzone_hint')}
                      </Text>
                    </Stack>

                    <Button
                      leftSection={<IconUpload size={18} />}
                      variant="filled"
                      size="md"
                      loading={isUploading}
                      disabled={isUploading}
                      style={{
                        marginTop: theme.spacing.xs,
                        pointerEvents: 'none',
                      }}
                    >
                      {isUploading ? t('upload.processing') : t('upload.selectFile', 'Select File')}
                    </Button>
                  </Stack>
                </Dropzone>
              </Paper>

              {/* Upload Progress - Only show while uploading */}
              {isUploading && uploadProgress > 0 && (
                <Paper
                  p="lg"
                  radius="md"
                  withBorder
                  style={{
                    backgroundColor: isDark
                      ? theme.colors.dark?.[8] || theme.colors.gray[9]
                      : theme.white,
                    borderColor: theme.colors.blue[6],
                    boxShadow: theme.shadows.sm,
                  }}
                >
                  <Stack gap="md">
                    <Group justify="space-between" align="center">
                      <Group gap="xs">
                        <Box
                          style={{
                            animation: 'spin 1s linear infinite',
                            display: 'inline-block',
                          }}
                        >
                          <IconFileZip size={20} color={theme.colors.blue[6]} />
                        </Box>
                        <Text size="md" fw={600}>
                          {uploadProgress < 80 ? t('upload.uploading') : t('upload.analyzing')}
                        </Text>
                      </Group>
                      <Badge color="blue" variant="light" size="lg">
                        {uploadProgress}%
                      </Badge>
                    </Group>
                    <Progress
                      value={uploadProgress}
                      color="blue"
                      size="lg"
                      radius="xl"
                      striped
                      animated
                    />
                  </Stack>
                  <style>{`
                  @keyframes spin {
                    from { transform: rotate(0deg); }
                    to { transform: rotate(360deg); }
                  }
                `}</style>
                </Paper>
              )}

              {/* Error Display with better UX */}
              {uploadError && !isUploading && (
                <Paper
                  p="lg"
                  radius="md"
                  withBorder
                  style={{
                    backgroundColor: isDark ? theme.colors.red[9] + '20' : theme.colors.red[0],
                    borderColor: theme.colors.red[6],
                  }}
                >
                  <Stack gap="md">
                    <Group gap="sm" align="flex-start">
                      <Box
                        style={{
                          alignItems: 'center',
                          backgroundColor: theme.colors.red[6],
                          borderRadius: '50%',
                          display: 'flex',
                          flexShrink: 0,
                          height: 32,
                          justifyContent: 'center',
                          width: 32,
                        }}
                      >
                        <IconX size={18} color={theme.white} strokeWidth={3} />
                      </Box>
                      <Stack gap="xs" style={{ flex: 1 }}>
                        <Text
                          size="md"
                          fw={600}
                          c={isDark ? theme.colors.red[4] : theme.colors.red[7]}
                        >
                          {t('upload.uploadFailed')}
                        </Text>
                        {uploadError === 'noConfigurationFound' ? (
                          <>
                            <Text size="sm" c="dimmed">
                              {t('upload.noConfigurationFound')}
                            </Text>
                            <Text size="xs" c="dimmed">
                              {t('upload.expectedFiles')}
                            </Text>
                          </>
                        ) : (
                          <Text size="sm" c="dimmed">
                            {/* Check if error is a translation key from our known keys */}
                            {['uploadError', 'invalidFileType', 'fileTooLarge'].includes(
                              uploadError
                            )
                              ? t(`upload.${uploadError}`)
                              : uploadError}
                          </Text>
                        )}
                      </Stack>
                    </Group>
                  </Stack>
                </Paper>
              )}
            </>
          ) : (
            <Stack gap="md" style={{ marginTop: theme.spacing.md }}>
              {/* Success Message - only show for upload mode */}
              {!isEditMode && hasUploadedFile && formData.labels && (
                <Paper
                  p="md"
                  radius="md"
                  withBorder
                  style={{
                    backgroundColor: isDark ? theme.colors.green[9] + '20' : theme.colors.green[0],
                    borderColor: theme.colors.green[6],
                  }}
                >
                  <Group gap="sm">
                    <Box
                      style={{
                        alignItems: 'center',
                        backgroundColor: theme.colors.green[6],
                        borderRadius: '50%',
                        display: 'flex',
                        height: 32,
                        justifyContent: 'center',
                        width: 32,
                      }}
                    >
                      <IconCheck size={18} color={theme.white} />
                    </Box>
                    <div style={{ flex: 1 }}>
                      <Text size="md" fw={600} c={theme.colors.green[7]}>
                        {t('upload.uploadComplete')}
                      </Text>
                      <Text size="sm" c="dimmed" mt={2}>
                        {t('upload.modelLoadedMessage', { count: formData.labels?.length || 0 })}
                      </Text>
                      {formData.fileName && (
                        <Text size="xs" c="dimmed" mt={4}>
                          {t('upload.fileName')}: {formData.fileName}
                        </Text>
                      )}
                    </div>
                  </Group>
                </Paper>
              )}

              {/* Validation Errors Display - Only show after submit attempt */}
              {Object.keys(validationErrors).length > 0 && (
                <Alert
                  variant="light"
                  color="red"
                  icon={<IconAlertTriangle size={16} />}
                  title={t('validation.errorsFound')}
                >
                  <Stack gap="xs">
                    <Text size="sm">{t('validation.fixErrorsBeforeSaving')}</Text>
                    <List size="sm" spacing="xs">
                      {Object.entries(validationErrors).map(([field, error]) => (
                        <List.Item key={field}>
                          <Text size="sm" c="red.7">
                            <strong>{t(`form.${field}`)}:</strong> {error}
                          </Text>
                        </List.Item>
                      ))}
                    </List>
                  </Stack>
                </Alert>
              )}

              {/* Model Configuration Form */}
              {hasUploadedFile && (
                <FormProvider {...methods}>
                  <form onSubmit={onSubmit}>
                    <Stack gap="lg">
                      <ModelConfigEditor
                        key={`model-config-${opened ? 'open' : 'closed'}`}
                        readOnly={false}
                      />

                      {/* Action Buttons */}
                      <Group justify="space-between" gap="md">
                        <div>
                          {/* Change File Button - Only in create mode */}
                          {!isEditMode && (
                            <Button
                              variant="outline"
                              color="blue"
                              size="md"
                              leftSection={<IconUpload size={16} />}
                              onClick={() => {
                                setHasUploadedFile(false);
                                setUploadError(null);
                                setUploadProgress(0);
                                setIsUploading(false);
                                reset(configToFormData(null));
                              }}
                            >
                              {t('upload.changeFile', 'Change File')}
                            </Button>
                          )}
                        </div>
                        <Group gap="md">
                          <Button variant="subtle" size="md" onClick={handleClose} type="button">
                            {t('form.cancel')}
                          </Button>
                          <Button
                            variant="filled"
                            color="blue"
                            size="md"
                            leftSection={
                              isEditMode ? <IconCheck size={18} /> : <IconUpload size={18} />
                            }
                            type="submit"
                            disabled={isSubmitting}
                            loading={isSubmitting}
                            title={
                              Object.keys(validationErrors).length > 0
                                ? t('validation.fixErrorsBeforeSaving')
                                : undefined
                            }
                          >
                            {isSubmitting
                              ? t('form.saving')
                              : isEditMode
                                ? t('form.save')
                                : t('upload.uploadAndConfigure')}
                          </Button>
                        </Group>
                      </Group>
                    </Stack>
                  </form>
                </FormProvider>
              )}
            </Stack>
          )}
        </Stack>
      </ScrollArea.Autosize>
    </Modal>
  );
}
