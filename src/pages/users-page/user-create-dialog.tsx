import { Box, Divider, Modal, Text, useComputedColorScheme, useMantineTheme } from '@mantine/core';
import { useTranslation } from 'react-i18next';

import { handleError } from '@/lib/errors/error-handler';
import { useResponsiveModal } from '@/lib/hooks';

import { useCreateUser } from '../../lib/queries/user';
import type { CreateUserRequest, UserGroups } from '../../lib/validator/user';
import { UserForm } from './user-form';

interface UserCreateDialogProps {
  opened: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export function UserCreateDialog({ opened, onClose, onSuccess }: UserCreateDialogProps) {
  const { t } = useTranslation(['users']);
  const createUser = useCreateUser();
  const theme = useMantineTheme();
  const computedColorScheme = useComputedColorScheme();
  const isDark = computedColorScheme === 'dark';
  
  // Use responsive modal hook
  const responsiveModal = useResponsiveModal({
    maxHeight: 600,
    minHeight: 400,
    size: 'md',
    viewportPadding: 24,
  });

  const handleSubmit = async (values: CreateUserRequest | { groups: UserGroups }) => {
    if ('username' in values) {
      try {
        await createUser.mutateAsync(values as CreateUserRequest);
        onSuccess?.();
        onClose();
      } catch (error) {
        handleError(error, {
          action: 'create',
          resource: 'user',
        }, {
          showNotification: true,
          t,
        });
      }
    }
  };

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={
        <Text size="xl" fw={700} c={isDark ? 'gray.0' : 'gray.9'} ta="center" style={{ width: '100%' }}>
          {t('users:createDialog.title')}
        </Text>
      }
      size={responsiveModal.size}
      centered={responsiveModal.centered}
      withinPortal
      styles={{
        ...responsiveModal.styles,
        body: {
          ...responsiveModal.styles.body,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          padding: 0,
        },
        content: {
          ...responsiveModal.styles.content,
          backgroundColor: isDark ? theme.colors.dark?.[7] || theme.colors.gray[9] : theme.white,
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
          onSubmit={handleSubmit} 
          isLoading={createUser.isPending}
          onCancel={onClose}
        />
      </Box>
    </Modal>
  );
}