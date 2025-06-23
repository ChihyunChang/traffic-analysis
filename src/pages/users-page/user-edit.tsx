import { Box, Divider, Modal, Text, useComputedColorScheme, useMantineTheme } from "@mantine/core";
import { useTranslation } from "react-i18next";

import { handleError } from '@/lib/errors/error-handler';
import { useUpdateUser } from "@/lib/queries/user";
import type { User, UserGroups } from "@/lib/validator/user";

import { UserForm } from "./user-form";

interface UserEditProps {
  user: User;
  opened: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export function UserEdit({ user, opened, onClose, onSuccess }: UserEditProps) {
  const { t } = useTranslation(["users"]);
  const updateMutation = useUpdateUser();
  const theme = useMantineTheme();
  const computedColorScheme = useComputedColorScheme();
  const isDark = computedColorScheme === 'dark';

  const handleSubmit = async (values: { groups: UserGroups }) => {
    try {
      // Only send changed fields
      const updates: Partial<{ groups: UserGroups }> = {};
      const userGroups = user.groups || [];
      if (JSON.stringify(values.groups) !== JSON.stringify(userGroups)) {
        updates.groups = values.groups;
      }
      
      await updateMutation.mutateAsync({ 
        data: updates, 
        id: user.id 
      });
      onSuccess?.();
      onClose();
    } catch (error) {
      handleError(error, {
        action: 'update',
        resource: 'user',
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
          {t("users:form.editUser")}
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
        <UserForm
          initialValues={{
            email: user.email,
            groups: user.groups,
            username: user.username,
          }}
          onSubmit={handleSubmit}
          submitLabel={t("common:action.save")}
          isLoading={updateMutation.isPending}
          isEdit
          onCancel={onClose}
        />
      </Box>
    </Modal>
  );
}