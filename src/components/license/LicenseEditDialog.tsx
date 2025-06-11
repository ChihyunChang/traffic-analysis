import { Button, Divider, Group, Modal, Stack, Switch, Text, TextInput, useComputedColorScheme, useMantineTheme } from "@mantine/core";
import { useForm } from "@mantine/form";
import { notifications } from '@mantine/notifications';
import { useTranslation } from "react-i18next";

import { Icons } from "@/components/icons";
import { handleError } from '@/lib/errors/error-handler';
import { useUpdateLicense } from "@/lib/queries/license";
import type { License } from "@/lib/validator/license";

interface LicenseEditDialogProps {
  license: License;
  opened: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export function LicenseEditDialog({ license, opened, onClose, onSuccess }: LicenseEditDialogProps) {
  const { t } = useTranslation(["licenses", "common"]);
  const updateMutation = useUpdateLicense();
  const theme = useMantineTheme();
  const computedColorScheme = useComputedColorScheme();
  const isDark = computedColorScheme === 'dark';

  const form = useForm({
    initialValues: {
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
      notifications.show({
        color: 'green',
        message: t('licenses:notifications.updateSuccessMessage'),
        title: t('licenses:notifications.updateSuccess'),
      });
      onSuccess?.();
      onClose();
    } catch (error) {
      handleError(error, {
        action: 'update',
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
          {t("licenses:form.editLicense")}
        </Text>
      }
      size="md"
      centered
      withinPortal
      styles={{
        content: {
          backgroundColor: isDark ? theme.colors.dark?.[7] || theme.colors.gray[9] : theme.white,
        },
        header: {
          backgroundColor: isDark ? theme.colors.dark?.[7] || theme.colors.gray[9] : theme.white,
          borderBottom: 'none',
          paddingBottom: theme.spacing.md,
        },
      }}
    >
      <Divider mb="lg" />
      <form onSubmit={form.onSubmit(handleSubmit)}>
        <Stack gap="md">
          <TextInput
            label={t("licenses:form.name")}
            placeholder={t("licenses:form.namePlaceholder")}
            leftSection={<Icons.FileText size={16} />}
            {...form.getInputProps("name")}
          />

          <TextInput
            label={t("licenses:form.fileName")}
            value={license.file_name}
            disabled
            leftSection={<Icons.File size={16} />}
          />

          <Switch
            label={t("licenses:form.setAsDefault")}
            description={t("licenses:form.setAsDefaultDescription")}
            checked={form.values.is_default}
            onChange={(event) => form.setFieldValue('is_default', event.currentTarget.checked)}
          />

          <Group justify="flex-end" mt="xl">
            <Button variant="subtle" onClick={onClose}>
              {t("common:action.cancel")}
            </Button>
            <Button type="submit" loading={updateMutation.isPending}>
              {t("common:action.save")}
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  );
}