import { Box, Divider, Modal, Text, useComputedColorScheme, useMantineTheme } from '@mantine/core';
import { useTranslation } from 'react-i18next';

import { handleError } from '@/lib/errors/error-handler';
import { useResponsiveModal } from '@/lib/hooks/use-responsive-modal';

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
  const modalProps = useResponsiveModal({
    maxHeight: 600,
    minHeight: 400, 
    // Reasonable padding from viewport edges
size: 'lg', 
    // Reduced max height to ensure content fits
viewportPadding: 80,
  });

  const handleSubmit = async (values: CreateLicenseRequest & { file: File }) => {
    try {
      await uploadLicense.mutateAsync(values);
      // Notification is handled by the mutation hook
      onSuccess?.();
      onClose();
    } catch (error) {
      console.error('License upload error:', error);
      handleError(
        error,
        {
          action: 'upload',
          resource: 'license',
        },
        {
          showNotification: true,
          t,
        }
      );
    }
  };

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={
        <Text
          size="xl"
          fw={700}
          c={isDark ? 'gray.0' : 'gray.9'}
          ta="center"
          style={{ width: '100%' }}
        >
          {t('licenses:createDialog.title')}
        </Text>
      }
      size={modalProps.size}
      centered={modalProps.centered}
      radius="md"
      withinPortal
      styles={{
        ...modalProps.styles,
        body: {
          ...modalProps.styles.body,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          padding: 0,
        },
        header: {
          borderBottom: 'none',
          flexShrink: 0,
          padding: '1rem',
          paddingBottom: theme.spacing.md,
        },
        inner: {
          padding: 0,
        },
      }}
    >
      <Box style={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0 }}>
        <Divider mb="lg" mx="1rem" style={{ flexShrink: 0 }} />
        <LicenseUpload
          onSubmit={handleSubmit}
          isLoading={uploadLicense.isPending}
          onCancel={onClose}
        />
      </Box>
    </Modal>
  );
}
