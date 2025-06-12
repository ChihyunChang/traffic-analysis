import { Box, List, ScrollArea, Stack, Text, ThemeIcon } from '@mantine/core';
import { notifications } from '@mantine/notifications';

import { Icons } from '@/components/icons';

interface ShowErrorOptions {
  title: string;
  errors: string[];
  singleErrorMessage?: string;
  multipleErrorsPrefix?: string;
}

// Consolidated error notification styles
const getErrorNotificationStyles = () => ({
  body: {
    overflow: 'visible' as const,
    width: '100%',
  },
  closeButton: {
    '&:hover': {
      backgroundColor: 'var(--mantine-color-gray-light-hover)',
    },
    color: 'var(--mantine-color-dimmed)',
    position: 'absolute' as const,
    right: 'var(--mantine-spacing-sm)',
    top: 'var(--mantine-spacing-md)',
    zIndex: 1,
  },
  description: {
    color: 'var(--mantine-color-text)',
    fontSize: '14px',
    marginTop: 'var(--mantine-spacing-xs)',
    paddingRight: 'var(--mantine-spacing-xl)',
  },
  icon: {
    alignSelf: 'flex-start' as const,
    backgroundColor: 'transparent',
    marginRight: 'var(--mantine-spacing-md)',
    marginTop: '0',
    width: 'auto',
  },
  loader: {
    marginRight: 'var(--mantine-spacing-md)',
  },
  root: {
    backgroundColor: 'var(--mantine-color-body)',
    borderLeft: '4px solid var(--mantine-color-red-6)',
    maxWidth: '400px',
    paddingBottom: 'var(--mantine-spacing-md)',
    paddingTop: 'var(--mantine-spacing-md)',
    position: 'relative' as const,
  },
  title: {
    color: 'var(--mantine-color-red-7)',
    fontSize: '16px',
    fontWeight: 600,
    lineHeight: '1.5',
    marginBottom: 0,
    paddingRight: 'var(--mantine-spacing-xl)',
  },
});

export function showValidationErrors({
  title,
  errors,
  singleErrorMessage,
  multipleErrorsPrefix,
}: ShowErrorOptions) {
  if (errors.length === 0) return;

  // For single error, use simple notification
  if (errors.length === 1) {
    notifications.show({
      autoClose: 8000,
      color: 'red',
      icon: (
        <ThemeIcon color="red" size="lg" radius="xl" variant="light">
          <Icons.AlertCircle size={18} />
        </ThemeIcon>
      ),
      message: singleErrorMessage || errors[0],
      styles: getErrorNotificationStyles,
      title,
      withCloseButton: true,
    });
    return;
  }

  // For multiple errors, use a custom notification with scrollable content
  notifications.show({
    autoClose: errors.length > 3 ? 20000 : 12000,
    color: 'red',
    icon: (
      <ThemeIcon color="red" size="lg" radius="xl" variant="light">
        <Icons.AlertCircle size={18} />
      </ThemeIcon>
    ),
    message: (
      <Stack gap="sm" style={{ paddingRight: 'var(--mantine-spacing-xl)', width: '100%' }}>
        <Text size="sm" fw={500}>
          {multipleErrorsPrefix || `Please fix the following ${errors.length} issues:`}
        </Text>
        <Box style={{ position: 'relative' }}>
          <ScrollArea
            h={180}
            type="auto"
            offsetScrollbars
            styles={() => ({
              scrollbar: {
                '&[data-orientation="vertical"] .mantine-ScrollArea-thumb': {
                  backgroundColor: 'var(--mantine-color-gray-4)',
                },
              },
              viewport: {
                paddingRight: '8px',
              },
            })}
          >
            <List
              size="sm"
              spacing="xs"
              icon={
                <ThemeIcon color="red" size={20} radius="xl" variant="light">
                  <Icons.ChevronRight size={12} />
                </ThemeIcon>
              }
              styles={() => ({
                item: {
                  color: 'var(--mantine-color-text)',
                  lineHeight: 1.7,
                  whiteSpace: 'normal',
                  wordBreak: 'break-word',
                },
                itemIcon: {
                  flexShrink: 0,
                  marginRight: '8px',
                  marginTop: '3px',
                },
                itemWrapper: {
                  alignItems: 'flex-start',
                  width: '100%',
                },
                root: {
                  paddingRight: '8px',
                },
              })}
            >
              {errors.map((error, index) => (
                <List.Item key={index}>{error}</List.Item>
              ))}
            </List>
          </ScrollArea>
        </Box>
      </Stack>
    ),
    styles: getErrorNotificationStyles,
    title,
    withCloseButton: true,
  });
}
