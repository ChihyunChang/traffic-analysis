import { Group, Select, Text, useComputedColorScheme } from '@mantine/core';
import { useTranslation } from 'react-i18next';

import { RECIPE_KIND_OPTIONS } from '../../../types/pagination';

interface RecipeFiltersProps {
  recipeKind?: string;
  onRecipeKindChange: (value: string | undefined) => void;
  loading?: boolean;
}

export function RecipeFilters({
  recipeKind,
  onRecipeKindChange,
  loading = false,
}: RecipeFiltersProps) {
  const { t } = useTranslation(['recipes', 'common']);
  const computedColorScheme = useComputedColorScheme('light');


  return (
    <Group gap="md" align="center">
      <Text size="sm" fw={500} c="dimmed">
        {t('common:filters')}:
      </Text>
      
      <Select
        placeholder={t('recipes:filters.type')}
        value={recipeKind || null}
        onChange={(value) => onRecipeKindChange(value || undefined)}
        data={RECIPE_KIND_OPTIONS.map(option => ({
          label: t(`recipes:taskTypes.${option.value}`),
          value: option.value,
        }))}
        size="sm"
        w={300}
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