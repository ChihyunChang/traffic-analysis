import {
  Box,
  Button,
  Divider,
  Group,
  Modal,
  Stack,
  Switch,
  Text,
  Textarea,
  TextInput,
  useComputedColorScheme,
  useMantineTheme,
} from '@mantine/core';
import { useForm } from '@mantine/form';
import { useTranslation } from 'react-i18next';

import { Icons } from '@/components/icons';
import { handleError } from '@/lib/errors/error-handler';
import { useUpdateLicense } from '@/lib/queries/license';
import type { License } from '@/lib/validator/license';

interface LicenseEditDialogProps {
  license: License;
  opened: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export function LicenseEditDialog({ license, opened, onClose, onSuccess }: LicenseEditDialogProps) {
  const { t } = useTranslation(['licenses', 'common']);
  const updateMutation = useUpdateLicense();
  const theme = useMantineTheme();
  const computedColorScheme = useComputedColorScheme();
  const isDark = computedColorScheme === 'dark';

  const form = useForm({
    initialValues: {
      description: license.description || '',
      is_default: license.is_default,
      name: license.name,
    },
  });

  const handleSubmit = async (values: typeof form.values) => {
    try {
      await updateMutation.mutateAsync({
        data: values,
        id: license.id,
      });
      // Notification is handled by the mutation hook
      onSuccess?.();
      onClose();
    } catch (error) {
      handleError(
        error,
        {
          action: 'update',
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
          {t('licenses:form.editLicense')}
        </Text>
      }
      size="md"
      centered
      withinPortal
      styles={{
        body: {
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          padding: 0,
        },
        content: {
          backgroundColor: isDark ? theme.colors.dark?.[7] || theme.colors.gray[9] : theme.white,
          display: 'flex',
          flexDirection: 'column',
        },
        header: {
          backgroundColor: isDark ? theme.colors.dark?.[7] || theme.colors.gray[9] : theme.white,
          borderBottom: 'none',
          paddingBottom: theme.spacing.md,
        },
        inner: {
          padding: 0,
        },
      }}
    >
      <Box style={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0 }}>
        <Divider mb="lg" mx="1rem" style={{ flexShrink: 0 }} />
        <form
          onSubmit={form.onSubmit(handleSubmit)}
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
            <Stack gap="md">
              <TextInput
                label={t('licenses:form.name')}
                placeholder={t('licenses:form.namePlaceholder')}
                leftSection={<Icons.FileText size={16} />}
                {...form.getInputProps('name')}
              />

              <Textarea
                label={t('licenses:form.description')}
                placeholder={t('licenses:form.descriptionPlaceholder')}
                minRows={2}
                maxRows={4}
                autosize
                {...form.getInputProps('description')}
              />

              <TextInput
                label={t('licenses:form.fileName')}
                value={license.stored_filename}
                readOnly
                leftSection={<Icons.File size={16} />}
              />

              <Switch
                label={t('licenses:form.setAsDefault')}
                description={t('licenses:form.setAsDefaultDescription')}
                checked={form.values.is_default}
                onChange={(event) => form.setFieldValue('is_default', event.currentTarget.checked)}
              />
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
              <Button variant="outline" onClick={onClose}>
                {t('common:action.cancel')}
              </Button>
              <Button type="submit" loading={updateMutation.isPending}>
                {t('common:action.save')}
              </Button>
            </Group>
          </Box>
        </form>
      </Box>
    </Modal>
  );
}
