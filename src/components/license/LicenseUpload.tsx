import {
  Box,
  Button,
  Center,
  FileButton,
  Group,
  Paper,
  Stack,
  Switch,
  Text,
  TextInput,
  Title,
  useComputedColorScheme,
  useMantineTheme,
} from '@mantine/core';
import { useForm, zodResolver } from '@mantine/form';
import {
  IconFile,
  IconLicense,
  IconUpload,
  IconX,
} from '@tabler/icons-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import type { CreateLicenseRequest } from '../../lib/validator/license';
import { createLicenseSchema } from '../../lib/validator/license';

interface LicenseUploadProps {
  onSubmit: (values: CreateLicenseRequest & { file: File }) => void;
  isLoading?: boolean;
  onCancel?: () => void;
}

export function LicenseUpload({ onSubmit, isLoading, onCancel }: LicenseUploadProps) {
  const { t } = useTranslation(['licenses', 'common']);
  const [file, setFile] = useState<File | null>(null);
  const theme = useMantineTheme();
  const computedColorScheme = useComputedColorScheme();
  const isDark = computedColorScheme === 'dark';

  const form = useForm<CreateLicenseRequest>({
    initialValues: {
      is_default: false,
      name: '',
    },
    validate: zodResolver(createLicenseSchema),
  });

  const handleSubmit = (values: CreateLicenseRequest) => {
    if (!file) {
      return;
    }
    onSubmit({ ...values, file });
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
    <form onSubmit={form.onSubmit(handleSubmit)}>
      <Box px="1rem">
        <Stack gap="lg">
          {/* License Details Section */}
          <Paper withBorder radius="md" p="lg">
          <Stack gap="md">
            <div>
              <Title order={5} mb={4}>{t('licenses:upload.licenseDetails')}</Title>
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
              <Title order={5} mb={4}>{t('licenses:upload.fileUpload')}</Title>
              <Text size="sm" c="dimmed">
                {t('licenses:upload.fileUploadDescription')}
              </Text>
            </div>

            {!file ? (
              <FileButton
                onChange={handleFileSelect}
                accept=".rsa,.pem,.key,.lic,.txt"
              >
                {(props) => (
                  <Paper
                    {...props}
                    withBorder
                    p="xl"
                    radius="md"
                    style={{
                      backgroundColor: isDark 
                        ? theme.colors.dark?.[7] || theme.colors.gray[8]
                        : theme.colors.gray[0],
                      borderColor: isDark 
                        ? theme.colors.dark?.[4] || theme.colors.gray[6]
                        : theme.colors.gray[3],
                      borderStyle: 'dashed',
                      cursor: 'pointer',
                      transition: 'all 0.2s ease',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.borderColor = theme.colors.blue[5];
                      e.currentTarget.style.backgroundColor = isDark 
                        ? theme.colors.dark?.[6] || theme.colors.gray[7]
                        : theme.colors.blue[0];
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.borderColor = isDark 
                        ? theme.colors.dark?.[4] || theme.colors.gray[6]
                        : theme.colors.gray[3];
                      e.currentTarget.style.backgroundColor = isDark 
                        ? theme.colors.dark?.[7] || theme.colors.gray[8]
                        : theme.colors.gray[0];
                    }}
                  >
                    <Center>
                      <Stack align="center" gap="xs">
                        <IconUpload 
                          size={48} 
                          color={theme.colors.blue[5]}
                          style={{ opacity: 0.6 }}
                        />
                        <Text size="lg" fw={500}>
                          {t('licenses:upload.clickToUpload')}
                        </Text>
                        <Text size="sm" c="dimmed">
                          {t('licenses:upload.supportedFormats')}
                        </Text>
                      </Stack>
                    </Center>
                  </Paper>
                )}
              </FileButton>
            ) : (
              <Paper
                withBorder
                p="md"
                radius="md"
                style={{
                  backgroundColor: isDark 
                    ? theme.colors.dark?.[7] || theme.colors.gray[8]
                    : theme.colors.gray[0],
                }}
              >
                <Group justify="space-between" wrap="nowrap">
                  <Group gap="sm" style={{ flex: 1, minWidth: 0 }}>
                    <IconFile 
                      size={32} 
                      color={theme.colors.blue[5]}
                    />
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
                    size="sm"
                    onClick={handleRemoveFile}
                    leftSection={<IconX size={16} />}
                  >
                    {t('common:button.remove')}
                  </Button>
                </Group>
              </Paper>
            )}

            <Text size="xs" c="dimmed" ta="center">
              {t('licenses:upload.maxFileSize')}
            </Text>
          </Stack>
        </Paper>

        {/* Action Buttons */}
        <Group justify="flex-end">
          {onCancel && (
            <Button 
              variant="outline" 
              onClick={onCancel} 
              disabled={isLoading}
              size="md"
            >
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
        </Stack>
      </Box>
    </form>
  );
}