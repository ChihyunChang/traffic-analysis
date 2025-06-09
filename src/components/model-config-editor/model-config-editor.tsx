import {
  Badge,
  Divider,
  Group,
  Paper,
  ScrollArea,
  Select,
  Stack,
  Text,
  Textarea,
  Title,
  useComputedColorScheme,
  useMantineTheme,
} from '@mantine/core';
import { useCallback } from 'react';
import { Controller, useFormContext } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import type { UIModelLabel } from '@/lib/validator/model';

import { LabelEditor } from './label-editor';

interface ModelConfigEditorProps {
  readOnly?: boolean;
}

export function ModelConfigEditor({ readOnly = false }: ModelConfigEditorProps) {
  const { t } = useTranslation(['models', 'common']);
  const theme = useMantineTheme();
  const computedColorScheme = useComputedColorScheme();
  const isDark = computedColorScheme === 'dark';
  
  // Get form context from parent FormProvider
  const { control, watch, setValue, getValues } = useFormContext();
  
  // Watch form fields
  const labels = watch('labels') || [];
  const fileName = watch('fileName');

  const handleUpdateLabel = useCallback(
    (id: string, updates: Partial<UIModelLabel>) => {
      const currentLabels = getValues('labels') || [];
      const updatedLabels = currentLabels.map((label: UIModelLabel) =>
        label.id === id ? { ...label, ...updates } : label
      );
      setValue('labels', updatedLabels, { shouldDirty: true });
    },
    [getValues, setValue]
  );

  // Toggling is disabled in model configuration - labels are always treated as enabled
  const handleToggleEnabled = useCallback(
    () => {
      // No-op - toggling is disabled in this context
    },
    []
  );

  const cardBg = isDark ? theme.colors.dark?.[7] || theme.colors.gray[8] : theme.white;
  const surfaceBg = isDark ? theme.colors.dark?.[6] || theme.colors.gray[7] : theme.colors.gray[0];

  return (
    <ScrollArea.Autosize mah={440}>
      <Stack gap="sm">
        {/* Model Information */}
        <Paper
          p="lg"
          radius="md"
          withBorder
          style={{
            backgroundColor: cardBg,
          }}
        >
          <Stack gap="md">
            <Group justify="space-between" align="center">
              <Title order={4}>{t('form.modelConfiguration')}</Title>

              <Group gap="xs">
                <Badge variant="outline" color="gray">
                  {labels.length} {t('form.labels')}
                </Badge>
              </Group>
            </Group>

            <Stack gap="md" mt="xs">
              <Group grow align="flex-start">
                <Controller
                  name="name"
                  control={control}
                  render={({ field }) => (
                    <div>
                      <Text size="sm" fw={500} mb={5}>
                        {t('form.modelName')}
                      </Text>
                      <Paper
                        p="sm"
                        withBorder
                        style={{
                          backgroundColor: surfaceBg,
                          borderColor: isDark
                            ? theme.colors.dark?.[4] || theme.colors.gray[6]
                            : theme.colors.gray[3],
                        }}
                      >
                        <Text size="sm">{field.value || t('form.modelNamePlaceholder')}</Text>
                      </Paper>
                    </div>
                  )}
                />

                <Controller
                  name="task"
                  control={control}
                  rules={{ required: t('validation.taskRequired') }}
                  render={({ field, fieldState }) => (
                    <Select
                      {...field}
                      label={
                        <>
                          {t('form.taskType')}
                          <Text component="span" c="red" ml={2}>*</Text>
                        </>
                      }
                      value={field.value || null}
                      onChange={(value) => field.onChange(value || '')}
                      data={[
                        { label: t('common:taskType.trafficStatistics'), value: 'trafficStatistics' },
                        { label: t('common:taskType.trainDetection'), value: 'trainDetection' },
                      ]}
                      placeholder={t('form.selectTaskType')}
                      clearable={false}
                      searchable={false}
                      comboboxProps={{
                        withinPortal: true,
                      }}
                      error={fieldState.error?.message}
                      readOnly={readOnly}
                    />
                  )}
                />
              </Group>

              {fileName && (
                <div>
                  <Text size="sm" fw={500} mb={5}>
                    {t('form.fileName')}
                  </Text>
                  <Paper
                    p="sm"
                    withBorder
                    style={{
                      backgroundColor: surfaceBg,
                      borderColor: isDark
                        ? theme.colors.dark?.[4] || theme.colors.gray[6]
                        : theme.colors.gray[3],
                    }}
                  >
                    <Text size="sm">{fileName}</Text>
                  </Paper>
                </div>
              )}

              <Controller
                name="description"
                control={control}
                rules={{
                  maxLength: {
                    message: t('validation.descriptionTooLong'),
                    value: 500
                  }
                }}
                render={({ field, fieldState }) => (
                  <Textarea
                    {...field}
                    label={t('form.description')}
                    placeholder={t('form.descriptionPlaceholder')}
                    minRows={2}
                    error={fieldState.error?.message}
                    readOnly={readOnly}
                  />
                )}
              />
            </Stack>
          </Stack>
        </Paper>

        {/* Label Management - Only show if labels exist */}
        {labels && labels.length > 0 && (
          <Paper p="lg" radius="md" withBorder style={{ backgroundColor: cardBg }}>
            <Stack gap="md">
              <Group justify="space-between" align="center">
                <Title order={4}>{t('form.labelConfiguration')}</Title>
              </Group>

              <Divider />

              <ScrollArea.Autosize mah={300}>
                <Stack gap="sm">
                  {labels.map((label: UIModelLabel) => (
                    <LabelEditor
                      key={`${label.id}-${readOnly ? 'readonly' : 'editable'}`}
                      label={label}
                      onUpdate={handleUpdateLabel}
                      onToggleEnabled={handleToggleEnabled}
                      isNew={false}
                      showReorderControls={false}
                      readOnly={readOnly}
                      readOnlyName={!readOnly}
                      hideEnabledToggle={true}
                    />
                  ))}
                </Stack>
              </ScrollArea.Autosize>
            </Stack>
          </Paper>
        )}

        {/* Show message when no labels are configured */}
        {(!labels || labels.length === 0) && (
          <Paper p="lg" radius="md" withBorder style={{ backgroundColor: cardBg }}>
            <Stack gap="md" align="center">
              <Title order={4}>{t('form.labelConfiguration')}</Title>
              <Text ta="center" c="dimmed" size="sm">
                {t('form.noLabelsConfigured')}
              </Text>
              <Text ta="center" c="dimmed" size="xs">
                {t('configuration.labelsWillAppearAfterTaskSelection')}
              </Text>
            </Stack>
          </Paper>
        )}
      </Stack>
    </ScrollArea.Autosize>
  );
}