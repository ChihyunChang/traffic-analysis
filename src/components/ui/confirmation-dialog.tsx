import {
  Button,
  Group,
  Modal,
  Stack,
  Text,
  useComputedColorScheme,
  useMantineTheme,
} from '@mantine/core';
import { useTranslation } from 'react-i18next';

interface ConfirmationDialogProps {
  opened: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  confirmColor?: 'red' | 'blue' | 'green' | 'orange';
  loading?: boolean;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
}

export function ConfirmationDialog({
  opened,
  onClose,
  onConfirm,
  title,
  message,
  confirmText,
  cancelText,
  confirmColor = 'blue',
  loading = false,
  size = 'sm',
}: ConfirmationDialogProps) {
  const { t } = useTranslation('common');
  const theme = useMantineTheme();
  const computedColorScheme = useComputedColorScheme();
  const isDark = computedColorScheme === 'dark';

  const finalCancelText = cancelText || t('action.cancel');
  const finalConfirmText = confirmText || t('action.confirm');

  const getConfirmButtonStyle = () => {
    if (confirmColor === 'red') {
      return {
        '&:hover': {
          backgroundColor: theme.colors.red[7],
        },
        backgroundColor: theme.colors.red[6],
      };
    }
    return {};
  };

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={title}
      centered
      size={size}
    >
      <Stack gap="md">
        <Text size="sm">{message}</Text>
        <Group justify="space-between">
          <Button
            variant="outline"
            onClick={onClose}
            disabled={loading}
            style={{
              borderColor: isDark
                ? theme.colors.dark[4]
                : theme.colors.gray[4],
              color: isDark
                ? theme.colors.gray[3]
                : theme.colors.gray[7],
            }}
          >
            {finalCancelText}
          </Button>
          <Button
            color={confirmColor}
            onClick={onConfirm}
            loading={loading}
            style={getConfirmButtonStyle()}
          >
            {finalConfirmText}
          </Button>
        </Group>
      </Stack>
    </Modal>
  );
}