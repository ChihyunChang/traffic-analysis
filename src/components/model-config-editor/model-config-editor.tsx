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
  TextInput,
  Title,
  useComputedColorScheme,
  useMantineTheme,
} from '@mantine/core';
import { useCallback, useEffect, useMemo } from 'react';
import { Controller, useFormContext } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { MODEL_TASK_TYPES } from '@/lib/constants/task-types';
import { getAutoSuggestedCategory } from '@/lib/constants/vehicle-categories';
import { useLicenses } from '@/lib/queries/license';
import type { License } from '@/lib/validator/license';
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

  // Fetch licenses for the selector
  const { data: licensesData, isLoading: licensesLoading } = useLicenses();

  // Watch form fields
  const watchedLabels = watch('labels');
  const labels = useMemo(() => watchedLabels || [], [watchedLabels]);
  const fileName = watch('fileName');
  const currentLicenseId = watch('licensesId');
  const taskType = watch('kind');

  // Set default license when licenses data becomes available and no license is selected
  useEffect(() => {
    if (licensesData && !licensesLoading && !readOnly && !currentLicenseId) {
      const licenses = licensesData.results || [];
      const defaultLicense = licenses.find((l: License) => l.is_default) || licenses[0];
      if (defaultLicense) {
        setValue('licensesId', defaultLicense.id.toString());
      }
    }
  }, [licensesData, licensesLoading, readOnly, currentLicenseId, setValue]);

  // Auto-categorize labels for traffic statistics when task type is set
  useEffect(() => {
    if (!readOnly && taskType?.startsWith('traffic_statistics') && labels.length > 0) {
      let hasChanges = false;
      const updatedLabels = labels.map((label: UIModelLabel) => {
        // Skip if label already has a vehicleCategory set (from API or user selection)
        if (label.vehicleCategory) {
          return label;
        }
        
        const suggestion = getAutoSuggestedCategory(label.name);
        
        // Only auto-categorize if we have a valid category suggestion (not null or empty string)
        if (suggestion !== null && suggestion !== '') {
          hasChanges = true;
          return { ...label, vehicleCategory: suggestion };
        }
        
        return label;
      });

      if (hasChanges) {
        setValue('labels', updatedLabels, { shouldDirty: true });
      }
    }
  }, [taskType, labels, readOnly, setValue]);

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
  const handleToggleEnabled = useCallback(() => {
    // No-op - toggling is disabled in this context
  }, []);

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
                  rules={{ required: t('validation.nameRequired') }}
                  render={({ field, fieldState }) => (
                    <TextInput
                      {...field}
                      label={
                        <>
                          {t('form.modelName')}
                          <Text component="span" c="red" ml={2}>
                            *
                          </Text>
                        </>
                      }
                      placeholder={t('form.modelNamePlaceholder')}
                      error={fieldState.error?.message}
                      readOnly={readOnly}
                    />
                  )}
                />

                <Controller
                  name="kind"
                  control={control}
                  rules={{ required: t('validation.kindRequired') }}
                  render={({ field, fieldState }) => (
                    <Select
                      {...field}
                      label={
                        <>
                          {t('form.type')}
                          <Text component="span" c="red" ml={2}>
                            *
                          </Text>
                        </>
                      }
                      value={field.value || null}
                      onChange={(value) => field.onChange(value || '')}
                      data={[
                        {
                          label: t('models:type.trafficStatistics'),
                          value: MODEL_TASK_TYPES.TRAFFIC_STATISTICS,
                        },
                        {
                          label: t('models:type.trainDetection'),
                          value: MODEL_TASK_TYPES.TRAIN_DETECTION,
                        },
                      ]}
                      placeholder={t('form.selectType')}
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

              {/* License and File Name Row */}
              <Group grow align="flex-start">
                {/* License Selector */}
                {!readOnly && (
                  <Controller
                    name="licensesId"
                    control={control}
                    rules={{
                      required: t('validation.licenseRequired', 'License selection is required'),
                    }}
                    render={({ field, fieldState }) => {
                      const licenses = licensesData?.results || [];
                      const licenseOptions = licenses.map((license: License) => ({
                        label: `${license.name}${license.is_default ? ' (Default)' : ''}`,
                        value: license.id.toString(),
                      }));

                      return (
                        <Select
                          {...field}
                          label={
                            <>
                              {t('form.license', 'License')}
                              <Text component="span" c="red" ml={2}>
                                *
                              </Text>
                            </>
                          }
                          value={field.value || null}
                          onChange={(value) => field.onChange(value || '')}
                          data={licenseOptions}
                          placeholder={t('form.selectLicense', 'Select a license')}
                          clearable={false}
                          searchable={true}
                          comboboxProps={{
                            withinPortal: true,
                          }}
                          error={fieldState.error?.message}
                          disabled={licenses.length === 0}
                          description={
                            licenses.length === 0
                              ? t(
                                  'form.noLicensesAvailable',
                                  'No licenses available. Please upload a license first.'
                                )
                              : undefined
                          }
                        />
                      );
                    }}
                  />
                )}

                {/* File Name Display */}
                {fileName && (
                  <div>
                    <Text size="sm" fw={500} mb={5}>
                      {t('form.fileName')}
                    </Text>
                    <Paper
                      p="sm"
                      withBorder
                      style={{
                        alignItems: 'center',
                        backgroundColor: surfaceBg,

                        borderColor: isDark
                          ? theme.colors.dark?.[4] || theme.colors.gray[6]
                          : theme.colors.gray[3],
                        display: 'flex',
                        height: 36,
                      }}
                    >
                      <Text size="sm">{fileName}</Text>
                    </Paper>
                  </div>
                )}
              </Group>

              <Controller
                name="description"
                control={control}
                rules={{
                  maxLength: {
                    message: t('validation.descriptionTooLong'),
                    value: 500,
                  },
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
                      readOnlyColor={true}
                      hideEnabledToggle={true}
                      taskType={taskType}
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
