import { Group, Select, Text, useComputedColorScheme } from '@mantine/core';
import { useTranslation } from 'react-i18next';

const TASK_STATUS_OPTIONS = [
  { translationKey: 'not_started', value: 'Not started' },
  { translationKey: 'pending', value: 'Pending' },
  { translationKey: 'running', value: 'Running' },
  { translationKey: 'stopped', value: 'Stopped' },
  { translationKey: 'failed', value: 'Failed' },
  { translationKey: 'completed', value: 'Completed' },
];

interface TaskFiltersProps {
  status?: string;
  onStatusChange: (value: string | undefined) => void;
  loading?: boolean;
}

export function TaskFilters({
  status,
  onStatusChange,
  loading = false,
}: TaskFiltersProps) {
  const { t } = useTranslation(['tasks', 'common']);
  const computedColorScheme = useComputedColorScheme('light');

  return (
    <Group gap="md" align="center">
      <Text size="sm" fw={500} c="dimmed">
        {t('common:filters')}:
      </Text>
      
      <Select
        placeholder={t('tasks:filters.status')}
        value={status || null}
        onChange={(value) => onStatusChange(value || undefined)}
        data={TASK_STATUS_OPTIONS.map(option => ({
          label: t(`tasks:status.${option.translationKey}`),
          value: option.value,
        }))}
        size="sm"
        w={200}
        clearable
        disabled={loading}
        styles={(theme) => ({
          input: {
            backgroundColor: computedColorScheme === 'dark' ? theme.colors.dark[6] : theme.white,
            borderColor: computedColorScheme === 'dark' ? theme.colors.dark[4] : theme.colors.gray[3],
          },
        })}
      />
    </Group>
  );
}