import { Group, Select, Text, useComputedColorScheme } from '@mantine/core';
import { useTranslation } from 'react-i18next';

import { MODEL_KIND_OPTIONS } from '../../../types/pagination';

interface ModelFiltersProps {
  modelKind?: string;
  onModelKindChange: (value: string | undefined) => void;
  loading?: boolean;
}

export function ModelFilters({
  modelKind,
  onModelKindChange,
  loading = false,
}: ModelFiltersProps) {
  const { t } = useTranslation(['models', 'common']);
  const computedColorScheme = useComputedColorScheme('light');


  return (
    <Group gap="md" align="center">
      <Text size="sm" fw={500} c="dimmed">
        {t('common:filters')}:
      </Text>
      
      <Select
        placeholder={t('models:filters.type')}
        value={modelKind || null}
        onChange={(value) => onModelKindChange(value || undefined)}
        data={MODEL_KIND_OPTIONS.map(option => ({
          label: t(`models:taskType.${option.value === 'train_detection' ? 'trainDetection' : 'trafficStatistics'}`),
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