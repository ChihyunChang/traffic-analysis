import { Group, Select, Text, useComputedColorScheme } from '@mantine/core';
import { useTranslation } from 'react-i18next';

const IS_DEFAULT_OPTIONS = [
  { label: 'Default licenses', value: 'true' },
  { label: 'Custom licenses', value: 'false' },
];

interface LicenseFiltersProps {
  isDefault?: string;
  onIsDefaultChange: (value: string | undefined) => void;
  loading?: boolean;
}

export function LicenseFilters({
  isDefault,
  onIsDefaultChange,
  loading = false,
}: LicenseFiltersProps) {
  const { t } = useTranslation(['licenses', 'common']);
  const computedColorScheme = useComputedColorScheme('light');

  return (
    <Group gap="md" align="center">
      <Text size="sm" fw={500} c="dimmed">
        {t('common:filters')}:
      </Text>
      
      <Select
        placeholder={t('licenses:filters.type')}
        value={isDefault || null}
        onChange={(value) => onIsDefaultChange(value || undefined)}
        data={IS_DEFAULT_OPTIONS.map(option => ({
          label: t(`licenses:types.${option.value === 'true' ? 'default' : 'custom'}`),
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