import { Divider, Modal, Text, useComputedColorScheme,useMantineTheme } from '@mantine/core';
import { useTranslation } from 'react-i18next';

import { handleError } from '@/lib/errors/error-handler';

import { useUploadLicense } from '../../lib/queries/license';
import type { CreateLicenseRequest } from '../../lib/validator/license';
import { LicenseUpload } from './LicenseUpload';

interface LicenseCreateDialogProps {
  opened: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export function LicenseCreateDialog({ opened, onClose, onSuccess }: LicenseCreateDialogProps) {
  const { t } = useTranslation(['licenses']);
  const theme = useMantineTheme();
  const colorScheme = useComputedColorScheme();
  const isDark = colorScheme === 'dark';
  const uploadLicense = useUploadLicense();

  const handleSubmit = async (values: CreateLicenseRequest & { file: File }) => {
    try {
      console.log('Submitting license upload with values:', values);
      await uploadLicense.mutateAsync(values);
      // Notification is handled by the mutation hook
      onSuccess?.();
      onClose();
    } catch (error) {
      console.error('License upload error:', error);
      handleError(error, {
        action: 'upload',
        resource: 'license',
      }, {
        showNotification: true,
        t,
      });
    }
  };

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={
        <Text size="xl" fw={700} c={isDark ? 'gray.0' : 'gray.9'} ta="center" style={{ width: '100%' }}>
          {t('licenses:createDialog.title')}
        </Text>
      }
      size="lg"
      centered
      radius="md"
      withinPortal
      styles={{
        body: {
          maxHeight: 'calc(100vh - 120px)',
          overflow: 'hidden',
          padding: 0,
        },
        content: {
          display: 'flex',
          flexDirection: 'column',
          maxHeight: 'calc(100vh - 120px)',
        },
        header: {
          borderBottom: 'none',
          flexShrink: 0,
          padding: '1rem',
          paddingBottom: theme.spacing.md,
        }
      }}
      scrollAreaComponent={undefined}
    >
      <Divider mb="lg" mx="1rem" />
      <LicenseUpload 
        onSubmit={handleSubmit} 
        isLoading={uploadLicense.isPending}
        onCancel={onClose}
      />
    </Modal>
  );
}