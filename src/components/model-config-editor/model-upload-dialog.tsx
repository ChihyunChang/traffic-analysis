import {
  Badge,
  Box,
  Button,
  Group,
  Modal,
  Paper,
  Progress,
  Stack,
  Text,
  Title,
  useComputedColorScheme,
  useMantineTheme,
} from '@mantine/core';
import { Dropzone, type FileRejection } from '@mantine/dropzone';
import { IconCheck, IconFileZip, IconUpload, IconX } from '@tabler/icons-react';
import { useCallback, useEffect, useState } from 'react';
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
}

export function ModelUploadDialog({
  opened,
  onClose,
  onModelConfigured,
  title,
  isEditMode = false,
  initialConfig,
}: ModelUploadDialogProps) {
  const { t } = useTranslation('models');
  const theme = useMantineTheme();
  const computedColorScheme = useComputedColorScheme();
  const isDark = computedColorScheme === 'dark';
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [modelConfig, setModelConfig] = useState<ModelConfig | null>(
    isEditMode && initialConfig ? initialConfig : null
  );
  const [error, setError] = useState<string | null>(null);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);

  const surfaceBg = isDark ? theme.colors.dark?.[6] || theme.colors.gray[7] : theme.colors.gray[0];

  // If in edit mode with initial config, we should show the editor directly
  const shouldShowUploadScreen = !isEditMode || !initialConfig;

  // Update modelConfig when modal opens or props change
  useEffect(() => {
    if (opened) {
      if (isEditMode && initialConfig) {
        setModelConfig(initialConfig);
        setUploadedFileName(initialConfig.fileName || null);
      } else if (!isEditMode) {
        // Reset to null for create mode
        setModelConfig(null);
        setError(null);
        setUploadProgress(0);
        setIsUploading(false);
        setUploadedFileName(null);
      }
    }
  }, [isEditMode, initialConfig, opened]);

  const handleFileUpload = useCallback(
    async (files: File[]) => {
      const file = files[0];
      if (!file) return;

      setIsUploading(true);
      setUploadProgress(0);
      setError(null);
      setUploadedFileName(file.name);

      // Handle upload with better progress
      let progressInterval: number | null = null;

      try {
        // Simulate upload progress
        progressInterval = setInterval(() => {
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
          setModelConfig({ ...result.config, fileName: file.name });
          // Clear progress after success
          setTimeout(() => {
            setUploadProgress(0);
            setIsUploading(false);
          }, 500);
        } else {
          // On error, don't show 100% progress
          setUploadProgress(0);
          setIsUploading(false);

          // Set error - the error might be a translation key or actual message
          setError(result.error || 'uploadError');
        }
      } catch (err) {
        if (progressInterval) {
          clearInterval(progressInterval);
        }
        setUploadProgress(0);
        setIsUploading(false);
        setError(err instanceof Error ? err.message : t('upload.uploadError'));
      }
    },
    [t]
  );

  const handleFileReject = useCallback(
    (rejectedFiles: FileRejection[]) => {
      console.log('Rejected files:', rejectedFiles);
      if (rejectedFiles.length > 0) {
        const file = rejectedFiles[0];
        const errors = file.errors || [];
        if (errors.length > 0) {
          const errorMessages = errors.map((error) => error.message).join(', ');
          setError(`File rejected: ${errorMessages}`);
        } else {
          setError(t('upload.invalidFileType'));
        }
      }
    },
    [t]
  );

  const handleClose = useCallback(() => {
    // Reset all state when closing
    setModelConfig(null);
    setError(null);
    setUploadProgress(0);
    setIsUploading(false);
    setUploadedFileName(null);
    onClose();
  }, [onClose]);

  const handleSaveConfig = useCallback(() => {
    if (modelConfig && onModelConfigured) {
      onModelConfigured(modelConfig, uploadedFileName || undefined);
      handleClose();
    }
  }, [modelConfig, onModelConfigured, handleClose, uploadedFileName]);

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
      <Stack gap="lg">
        {!modelConfig && shouldShowUploadScreen ? (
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
            {error && !isUploading && (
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
                      {error === 'noConfigurationFound' ? (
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
                          {['uploadError', 'invalidFileType', 'fileTooLarge'].includes(error)
                            ? t(`upload.${error}`)
                            : error}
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
            {!isEditMode && modelConfig && (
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
                      {t('upload.modelLoadedMessage', { count: modelConfig.labels?.length || 0 })}
                    </Text>
                    {uploadedFileName && (
                      <Text size="xs" c="dimmed" mt={4}>
                        {t('upload.fileName')}: {uploadedFileName}
                      </Text>
                    )}
                  </div>
                </Group>
              </Paper>
            )}

            {/* Model Configuration Section */}
            {modelConfig && (
              <Box>
                <ModelConfigEditor
                  key={`model-config-${opened ? 'open' : 'closed'}`}
                  config={modelConfig}
                  onConfigChange={setModelConfig}
                  readOnly={true}
                />
              </Box>
            )}

            {/* Action Buttons */}
            <Group justify="flex-end" gap="md">
              <Button variant="subtle" size="md" onClick={handleClose}>
                {t('form.cancel')}
              </Button>
              <Button
                variant="filled"
                color="blue"
                size="md"
                leftSection={isEditMode ? <IconCheck size={18} /> : <IconUpload size={18} />}
                onClick={handleSaveConfig}
              >
                {isEditMode ? t('form.save') : t('upload.uploadAndConfigure')}
              </Button>
            </Group>
          </Stack>
        )}
      </Stack>
    </Modal>
  );
}
