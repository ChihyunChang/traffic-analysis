import {
  Box,
  Button,
  Group,
  Paper,
  Stack,
  Switch,
  Text,
  Textarea,
  TextInput,
  Title,
  useComputedColorScheme,
  useMantineTheme,
} from '@mantine/core';
import { Dropzone } from '@mantine/dropzone';
import { useForm, zodResolver } from '@mantine/form';
import { notifications } from '@mantine/notifications';
import { IconFile, IconLicense, IconUpload, IconX } from '@tabler/icons-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import type { CreateLicenseFormData, CreateLicenseRequest } from '../../lib/validator/license';
import { createLicenseFormSchema } from '../../lib/validator/license';

interface LicenseUploadProps {
  onSubmit: (values: CreateLicenseRequest) => void;
  isLoading?: boolean;
  onCancel?: () => void;
}

export function LicenseUpload({ onSubmit, isLoading, onCancel }: LicenseUploadProps) {
  const { t } = useTranslation(['licenses', 'common']);
  const [file, setFile] = useState<File | null>(null);
  const theme = useMantineTheme();
  const computedColorScheme = useComputedColorScheme();
  const isDark = computedColorScheme === 'dark';

  const form = useForm<CreateLicenseFormData>({
    initialValues: {
      description: '',
      file: undefined,
      is_default: false,
      name: '',
    },
    validate: zodResolver(createLicenseFormSchema),
  });

  const handleSubmit = (values: CreateLicenseFormData) => {
    if (!file) {
      return;
    }
    const submitData: CreateLicenseRequest = {
      description: values.description || '',
      file: file,
      is_default: values.is_default,
      name: values.name,
    };
    onSubmit(submitData);
  };

  const handleFileSelect = (selectedFile: File | null) => {
    if (selectedFile) {
      setFile(selectedFile);
      // Auto-fill name if empty
      if (!form.values.name) {
        const nameWithoutExtension = selectedFile.name.replace(/\.[^/.]+$/, '');
        form.setFieldValue('name', nameWithoutExtension);
      }
    }
  };

  const handleRemoveFile = () => {
    setFile(null);
  };

  // Calculate completion status
  const hasName = !!form.values.name;
  const hasFile = !!file;
  const isComplete = hasName && hasFile;

  // Format file size
  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <form
      onSubmit={form.onSubmit((values) => handleSubmit(values))}
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        minHeight: 0,
        overflow: 'hidden',
      }}
    >
      {/* Scrollable content */}
      <Box
        style={{
          flex: '1 1 auto',
          maxHeight: '100%',
          minHeight: 0,
          overflowX: 'hidden',
          overflowY: 'auto',
        }}
        px="1rem"
        py="md"
      >
        <Stack gap="lg">
          {/* License Details Section */}
          <Paper withBorder radius="md" p="lg">
            <Stack gap="md">
              <div>
                <Title order={5} mb={4}>
                  {t('licenses:upload.licenseDetails')}
                </Title>
                <Text size="sm" c="dimmed">
                  {t('licenses:upload.licenseDetailsDescription')}
                </Text>
              </div>

              <TextInput
                label={t('licenses:form.name')}
                placeholder={t('licenses:form.namePlaceholder')}
                leftSection={<IconLicense size={16} />}
                size="md"
                withAsterisk
                {...form.getInputProps('name')}
              />

              <Textarea
                label={t('licenses:form.description')}
                placeholder={t('licenses:form.descriptionPlaceholder')}
                size="md"
                minRows={2}
                maxRows={3}
                autosize
                {...form.getInputProps('description')}
              />

              <Switch
                label={t('licenses:form.setAsDefault')}
                description={t('licenses:form.setAsDefaultDescription')}
                size="md"
                {...form.getInputProps('is_default', { type: 'checkbox' })}
              />
            </Stack>
          </Paper>

          {/* File Upload Section */}
          <Paper withBorder radius="md" p="lg">
            <Stack gap="md">
              <div>
                <Title order={5} mb={4}>
                  {t('licenses:upload.fileUpload')}
                </Title>
                <Text size="sm" c="dimmed">
                  {t('licenses:upload.fileUploadDescription')}
                </Text>
              </div>

              {!file ? (
                <Dropzone
                  onDrop={(files) => handleFileSelect(files[0])}
                  onReject={(files) => {
                    const errors = files[0]?.errors;
                    if (errors?.length) {
                      const errorMessage = errors
                        .map((err) => {
                          if (err.code === 'file-too-large') {
                            return t('licenses:upload.fileTooLarge');
                          }
                          if (err.code === 'file-invalid-type') {
                            return t('licenses:upload.invalidFileType');
                          }
                          return err.message;
                        })
                        .join(', ');

                      notifications.show({
                        color: 'red',
                        message: errorMessage,
                        title: t('licenses:upload.fileRejected'),
                      });
                    }
                  }}
                  maxSize={10 * 1024 ** 2} // 10MB
                  accept={{
                    'application/octet-stream': ['.rsa'],
                    'application/x-pkcs7': ['.rsa'],
                  }}
                  multiple={false}
                  styles={{
                    inner: {
                      pointerEvents: 'all',
                    },
                    root: {
                      '&:hover': {
                        backgroundColor: isDark
                          ? theme.colors.dark?.[5] || theme.colors.gray[6]
                          : theme.colors.blue[0],
                        borderColor: theme.colors.blue[6],
                      },
                      backgroundColor: isDark
                        ? theme.colors.dark?.[6] || theme.colors.gray[7]
                        : theme.colors.gray[0],
                      border: `2px dashed ${isDark ? theme.colors.dark?.[4] || theme.colors.gray[6] : theme.colors.gray[4]}`,
                      borderRadius: theme.radius.lg,
                      cursor: 'pointer',
                      minHeight: 200,
                      transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                    },
                  }}
                >
                  <Stack
                    gap="md"
                    align="center"
                    justify="center"
                    style={{ minHeight: 180, pointerEvents: 'none' }}
                  >
                    <Box
                      style={{
                        alignItems: 'center',
                        backgroundColor: isDark
                          ? theme.colors.dark?.[4] || theme.colors.gray[6]
                          : theme.colors.gray[2],
                        borderRadius: '50%',
                        display: 'flex',
                        height: 64,
                        justifyContent: 'center',
                        width: 64,
                      }}
                    >
                      <Dropzone.Accept>
                        <IconUpload
                          style={{ color: theme.colors.blue[6] }}
                          size={32}
                          stroke={1.5}
                        />
                      </Dropzone.Accept>
                      <Dropzone.Reject>
                        <IconX style={{ color: theme.colors.red[6] }} size={32} stroke={1.5} />
                      </Dropzone.Reject>
                      <Dropzone.Idle>
                        <IconLicense
                          style={{ color: theme.colors.gray[6] }}
                          size={32}
                          stroke={1.5}
                        />
                      </Dropzone.Idle>
                    </Box>

                    <Stack gap="xs" align="center">
                      <Title order={4} fw={600}>
                        {t('licenses:upload.uploadLicense')}
                      </Title>
                      <Text size="sm" c="dimmed" ta="center">
                        {t('licenses:upload.dragAndDrop')}
                      </Text>
                      <Text size="xs" c="dimmed" ta="center">
                        {t('licenses:upload.supportedFormats')} • {t('licenses:upload.maxFileSize')}
                      </Text>
                    </Stack>

                    <Button
                      variant="filled"
                      color="blue"
                      size="md"
                      leftSection={<IconUpload size={18} />}
                      style={{
                        borderRadius: theme.radius.xl,
                        pointerEvents: 'none',
                      }}
                    >
                      {t('licenses:upload.selectFile')}
                    </Button>
                  </Stack>
                </Dropzone>
              ) : (
                <Paper
                  withBorder
                  p="sm"
                  radius="md"
                  style={{
                    backgroundColor: isDark
                      ? theme.colors.dark?.[7] || theme.colors.gray[8]
                      : theme.colors.gray[0],
                  }}
                >
                  <Group justify="space-between" wrap="nowrap">
                    <Group gap="xs" style={{ flex: 1, minWidth: 0 }}>
                      <IconFile size={24} color={theme.colors.blue[5]} />
                      <Box style={{ flex: 1, minWidth: 0 }}>
                        <Text size="sm" fw={500} truncate>
                          {file.name}
                        </Text>
                        <Text size="xs" c="dimmed">
                          {formatFileSize(file.size)}
                        </Text>
                      </Box>
                    </Group>
                    <Button
                      variant="subtle"
                      color="red"
                      size="xs"
                      onClick={handleRemoveFile}
                      leftSection={<IconX size={14} />}
                    >
                      {t('common:button.remove')}
                    </Button>
                  </Group>
                </Paper>
              )}
            </Stack>
          </Paper>
        </Stack>
      </Box>

      {/* Fixed footer */}
      <Box
        style={{
          backgroundColor: isDark ? theme.colors.dark?.[7] : theme.white,
          borderTop: `1px solid ${isDark ? theme.colors.dark?.[4] : theme.colors.gray[2]}`,
          flexShrink: 0,
          paddingTop: `${theme.spacing.sm}`,
        }}
      >
        <Group justify="flex-end">
          {onCancel && (
            <Button variant="outline" onClick={onCancel} disabled={isLoading} size="md">
              {t('common:button.cancel')}
            </Button>
          )}
          <Button
            type="submit"
            loading={isLoading}
            disabled={!isComplete}
            leftSection={<IconUpload size={18} />}
            size="md"
            color="blue"
          >
            {t('licenses:form.uploadLicense')}
          </Button>
        </Group>
      </Box>
    </form>
  );
}
