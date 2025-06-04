import { Box, Text, ThemeIcon } from '@mantine/core';
import { modals } from '@mantine/modals';

import { Icons } from '@/components/icons';
import type { ConfirmationModalProps } from '@/components/ui/confirmation-modal';

interface ConfirmOptions {
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  confirmColor?: ConfirmationModalProps['confirmColor'];
  icon?: ConfirmationModalProps['icon'];
  size?: ConfirmationModalProps['size'];
  onConfirm?: () => void | Promise<void>;
  variant?: 'standard' | 'warning';
  subMessage?: string;
}

export function showConfirmation(options: ConfirmOptions): void {
  const variant = options.variant || 'standard';
  const hasIcon = options.icon && options.icon !== 'none' && variant === 'warning';

  const getIcon = () => {
    switch (options.icon) {
      case 'danger':
        return <Icons.AlertTriangle size={20} />;
      case 'info':
        return <Icons.InfoCircle size={20} />;
      case 'question':
        return <Icons.HelpCircle size={20} />;
      case 'warning':
      default:
        return <Icons.AlertCircle size={20} />;
    }
  };

  const getIconColor = () => {
    switch (options.icon) {
      case 'danger':
        return 'red';
      case 'info':
        return 'blue';
      case 'question':
        return 'blue';
      case 'warning':
      default:
        return 'orange';
    }
  };

  modals.openConfirmModal({
    cancelProps:
      variant === 'warning'
        ? {
            color: options.confirmColor || 'red',
            fullWidth: true,
            radius: 'md',
            size: 'md',
            style: {
              fontWeight: 500,
              height: 44,
            },
            variant: 'filled',
          }
        : {
            color: 'gray',
            radius: 'md',
            size: 'md',
            style: {
              borderWidth: 1.5,
              fontWeight: 500,
              height: 38,
              minWidth: 90,
            },
            variant: 'outline',
          },
    centered: true,
    children: hasIcon ? (
      <Group gap="lg" align="flex-start" wrap="nowrap" mb={variant === 'warning' ? 'xl' : 'md'}>
        <Box
          style={{
            alignItems: 'center',
            backgroundColor: `var(--mantine-color-${getIconColor()}-1)`,
            borderRadius: '50%',
            display: 'flex',
            flexShrink: 0,
            height: 40,
            justifyContent: 'center',
            width: 40,
          }}
        >
          <ThemeIcon size={24} variant="transparent" color={getIconColor()}>
            {getIcon()}
          </ThemeIcon>
        </Box>
        <Box style={{ flex: 1, paddingTop: 2 }}>
          <Text size="md" style={{ color: 'var(--mantine-color-gray-7)', lineHeight: 1.6 }}>
            {options.message}
          </Text>
          {options.subMessage && (
            <Text size="sm" c="dimmed" mt={8} style={{ lineHeight: 1.5 }}>
              {options.subMessage}
            </Text>
          )}
        </Box>
      </Group>
    ) : variant === 'warning' ? (
      <div style={{ marginBottom: 24, textAlign: 'center' }}>
        <Text size="md" style={{ color: 'var(--mantine-color-gray-7)', lineHeight: 1.6 }}>
          {options.message}
        </Text>
        {options.subMessage && (
          <Text size="sm" c="dimmed" mt={12} style={{ lineHeight: 1.5 }}>
            {options.subMessage}
          </Text>
        )}
      </div>
    ) : (
      <Text size="md" style={{ color: 'var(--mantine-color-gray-7)', lineHeight: 1.6 }}>
        {options.message}
      </Text>
    ),
    confirmProps:
      variant === 'warning'
        ? {
            color: 'dark',
            fullWidth: true,
            radius: 'md',
            size: 'md',
            style: {
              '&:hover': {
                backgroundColor: 'var(--mantine-color-gray-0)',
              },
              backgroundColor: 'transparent',
              fontWeight: 500,
              height: 44,
            },
            variant: 'subtle',
          }
        : {
            color: options.confirmColor || 'red',
            radius: 'md',
            size: 'md',
            style: {
              fontWeight: 500,
              height: 38,
              minWidth: 110,
            },
            variant: 'filled',
          },
    labels:
      variant === 'warning'
        ? {
            cancel: options.confirmText || 'Confirm',
            confirm: options.cancelText || 'Cancel',
          }
        : {
            cancel: options.cancelText || 'Cancel',
            confirm: options.confirmText || 'Confirm',
          },
    onCancel: variant === 'warning' ? options.onConfirm : undefined,
    onConfirm: variant === 'warning' ? undefined : options.onConfirm,
    padding: 0,
    radius: 'lg',
    size: 440,
    styles: {
      body: {
        padding:
          variant === 'warning'
            ? 'var(--mantine-spacing-md) var(--mantine-spacing-xl) var(--mantine-spacing-xl)'
            : 'var(--mantine-spacing-lg) var(--mantine-spacing-xl) var(--mantine-spacing-xl)',
      },
      close: {
        '&:hover': {
          backgroundColor: 'var(--mantine-color-blue-0)',
          borderColor: 'var(--mantine-color-blue-7)',
        },
        alignItems: 'center',
        border: `2px solid var(--mantine-color-blue-6)`,
        borderRadius: '50%',
        color: 'var(--mantine-color-blue-6)',
        display: 'flex',
        height: 32,
        justifyContent: 'center',
        minHeight: 32,
        minWidth: 32,
        padding: 0,
        svg: {
          height: 16,
          strokeWidth: 3,
          width: 16,
        },
        width: 32,
      },
      content: {
        border: 'none',
        overflow: 'visible',
      },
      header: {
        backgroundColor: 'transparent',
        borderBottom: 'none',
        padding: 'var(--mantine-spacing-xl) var(--mantine-spacing-xl) var(--mantine-spacing-xs)',
      },
      inner: {
        padding: 'var(--mantine-spacing-md)',
      },
      root: {
        zIndex: 1000,
      },
      title: {
        fontSize: 20,
        fontWeight: 600,
        lineHeight: 1.3,
      },
    },
    title: options.title,
  });
}

// Helper function to create a translated delete confirmation
export const openDeleteConfirmation = (
  t: (key: string, options?: Record<string, unknown>) => string,
  itemName: string,
  itemType: string,
  onConfirm?: () => void | Promise<void>
) => {
  modals.openConfirmModal({
    children: (
      <Text size="sm">{t('common:confirmations.deleteMessage', { itemName, itemType })}</Text>
    ),
    confirmProps: { color: 'red' },
    labels: {
      cancel: t('common:action.cancel'),
      confirm: t('common:confirmations.deleteButton', { itemType }),
    },
    onConfirm: () => {
      if (onConfirm) {
        onConfirm();
      }
    },
    title: t('common:confirmations.deleteTitle', { itemType }),
  });
};

// Simple delete confirmation function that accepts translated strings
export const confirmDelete = (
  itemName: string,
  itemType: string = 'item',
  onConfirm?: () => void | Promise<void>
) => {
  // Detect if itemType is in Chinese based on common Chinese characters
  const isChinese = /[\u4e00-\u9fa5]/.test(itemType);

  const title = isChinese ? `刪除${itemType}` : `Delete ${itemType}?`;
  const message = isChinese
    ? `您確定要刪除${itemType} '${itemName}' 嗎？此操作無法復原。`
    : `Are you sure you want to delete the ${itemType.toLowerCase()} '${itemName}'? This action cannot be undone.`;
  const confirmLabel = isChinese ? `刪除${itemType}` : `Delete ${itemType}`;
  const cancelLabel = isChinese ? '取消' : 'Cancel';

  modals.openConfirmModal({
    centered: true,
    children: <Text size="sm">{message}</Text>,
    confirmProps: { color: 'red' },
    labels: {
      cancel: cancelLabel,
      confirm: confirmLabel,
    },
    onConfirm: () => {
      if (onConfirm) {
        onConfirm();
      }
    },
    styles: {
      body: {
        '.mantine-Modal-inner': {
          alignItems: 'center',
        },
      },
      content: {
        '.mantine-Modal-footer': {
          borderTop: 'none',
          gap: 'var(--mantine-spacing-md)',
          justifyContent: 'space-between',
          marginTop: 'var(--mantine-spacing-md)',
          paddingTop: 0,
        },
      },
    },
    title,
  });
};

export const confirmRemove = (
  itemName: string,
  itemType: string = 'item',
  onConfirm?: () => void | Promise<void>
) =>
  showConfirmation({
    cancelText: 'Cancel',
    confirmColor: 'red',
    confirmText: 'Remove',
    message: `Are you sure you want to remove '${itemName}'? This action cannot be undone.`,
    onConfirm,
    title: `Remove ${itemType}`,
    variant: 'standard',
  });

export const confirmNavigation = (
  title: string,
  message: string,
  confirmText: string = 'Leave',
  cancelText: string = 'Stay',
  onConfirm?: () => void | Promise<void>
) =>
  showConfirmation({
    cancelText,
    confirmColor: 'red',
    confirmText,
    icon: 'warning',
    message,
    onConfirm,
    title,
    variant: 'warning',
  });

export const confirmDataLoss = (
  title: string = 'Leave Recipe Creation?',
  message: string = 'You have unsaved changes in your recipe. Are you sure you want to leave?',
  subMessage?: string,
  onConfirm?: () => void | Promise<void>
) =>
  showConfirmation({
    cancelText: 'Continue Editing',
    confirmColor: 'red',
    confirmText: 'Exit',
    icon: 'none',
    message,
    onConfirm,
    subMessage: subMessage || 'All your progress will be lost.',
    title,
    variant: 'warning',
  });

export const confirmAction = (
  title: string,
  message: string,
  confirmText: string = 'Confirm',
  onConfirm?: () => void | Promise<void>
) =>
  showConfirmation({
    cancelText: 'Cancel',
    confirmColor: 'blue',
    confirmText,
    message,
    onConfirm,
    title,
    variant: 'standard',
  });
