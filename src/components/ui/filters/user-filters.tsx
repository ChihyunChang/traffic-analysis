import { Group, Select, Text, useComputedColorScheme } from '@mantine/core';
import { useTranslation } from 'react-i18next';

// These would typically come from your API or constants
const USER_GROUP_OPTIONS = [
  { translationKey: 'admin', value: 'Admin' },
  { translationKey: 'operator', value: 'Operator' },
];

interface UserFiltersProps {
  group?: string;
  onGroupChange: (value: string | undefined) => void;
  loading?: boolean;
}

export function UserFilters({
  group,
  onGroupChange,
  loading = false,
}: UserFiltersProps) {
  const { t } = useTranslation(['users', 'common']);
  const computedColorScheme = useComputedColorScheme('light');

  return (
    <Group gap="md" align="center">
      <Text size="sm" fw={500} c="dimmed">
        {t('common:filters')}:
      </Text>
      
      <Select
        placeholder={t('users:filters.group')}
        value={group || null}
        onChange={(value) => onGroupChange(value || undefined)}
        data={USER_GROUP_OPTIONS.map(option => ({
          label: t(`users:groups.${option.translationKey}`),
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