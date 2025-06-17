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
import {
  IconFile,
  IconLicense,
  IconUpload,
  IconX,
} from '@tabler/icons-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import type { CreateLicenseFormData,CreateLicenseRequest } from '../../lib/validator/license';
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
      name: values.name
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
    <form onSubmit={form.onSubmit((values) => handleSubmit(values))}>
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
              <Title order={5} mb={4}>{t('licenses:upload.fileUpload')}</Title>
              <Text size="sm" c="dimmed">
                {t('licenses:upload.fileUploadDescription')}
              </Text>
            </div>

            {!file ? (
              <Dropzone
                onDrop={(files) => handleFileSelect(files[0])}
                onReject={(files) => console.log('rejected files', files)}
                maxSize={10 * 1024 ** 2} // 10MB
                accept={{
                  'application/octet-stream': ['.rsa', '.key', '.lic'],
                  'application/pkcs7-mime': ['.p7b', '.p7c'],
                  'application/x-pem-file': ['.pem'],
                  'application/x-pkcs7': ['.rsa'],
                  'application/x-x509-ca-cert': ['.pem', '.crt', '.cer'],
                  'text/plain': ['.txt', '.key', '.lic'],
                }}
                multiple={false}
                style={{ cursor: 'pointer' }}
              >
                <Stack align="center" gap="md" py="xl" style={{ pointerEvents: 'none' }}>
                  <Dropzone.Accept>
                    <IconUpload
                      style={{ color: 'var(--mantine-color-blue-6)', height: 52, width: 52 }}
                      stroke={1.5}
                    />
                  </Dropzone.Accept>
                  <Dropzone.Reject>
                    <IconX
                      style={{ color: 'var(--mantine-color-red-6)', height: 52, width: 52 }}
                      stroke={1.5}
                    />
                  </Dropzone.Reject>
                  <Dropzone.Idle>
                    <IconUpload
                      style={{ color: 'var(--mantine-color-dimmed)', height: 52, width: 52 }}
                      stroke={1.5}
                    />
                  </Dropzone.Idle>

                  <Stack align="center" gap="xs">
                    <Text size="lg" fw={500}>
                      {t('licenses:upload.clickToUpload')}
                    </Text>
                    <Text size="sm" c="dimmed">
                      {t('licenses:upload.supportedFormats')}
                    </Text>
                    <Text size="xs" c="dimmed">
                      {t('licenses:upload.maxFileSize')}
                    </Text>
                  </Stack>
                </Stack>
              </Dropzone>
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