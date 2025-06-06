import {
  ActionIcon,
  Alert,
  Badge,
  Button,
  Divider,
  Group,
  Paper,
  ScrollArea,
  Select,
  Stack,
  Text,
  Textarea,
  Title,
  Tooltip,
  useComputedColorScheme,
  useMantineTheme,
} from '@mantine/core';
import { IconSettings } from '@tabler/icons-react';
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';

import type { ModelConfig, ModelLabel } from '@/types/model';

import { LabelEditor } from './label-editor';

interface ModelConfigEditorProps {
  config: ModelConfig | null;
  onConfigChange: (config: ModelConfig) => void;
  onSave?: () => void;
  readOnly?: boolean;
}

export function ModelConfigEditor({
  config,
  onConfigChange,
  onSave,
  readOnly = false,
}: ModelConfigEditorProps) {
  const { t } = useTranslation(['models', 'common']);
  const theme = useMantineTheme();
  const computedColorScheme = useComputedColorScheme();
  const isDark = computedColorScheme === 'dark';

  const handleUpdateLabel = useCallback(
    (id: string, updates: Partial<ModelLabel>) => {
      if (!config) return;
      const updatedLabels = config.labels.map((label) =>
        label.id === id ? { ...label, ...updates } : label
      );
      onConfigChange({ ...config, labels: updatedLabels });
    },
    [config, onConfigChange]
  );

  const handleToggleEnabled = useCallback(
    (id: string) => {
      if (!config) return;
      const updatedLabels = config.labels.map((label) =>
        label.id === id ? { ...label, enabled: !label.enabled } : label
      );
      onConfigChange({ ...config, labels: updatedLabels });
    },
    [config, onConfigChange]
  );

  // Delete functionality removed

  const handleToggleAllEnabled = useCallback(() => {
    if (!config) return;
    const allEnabled = config.labels.every((label) => label.enabled !== false);
    const updatedLabels = config.labels.map((label) => ({
      ...label,
      enabled: !allEnabled,
    }));
    onConfigChange({ ...config, labels: updatedLabels });
  }, [config, onConfigChange]);

  const cardBg = isDark ? theme.colors.dark?.[7] || theme.colors.gray[8] : theme.white;
  const surfaceBg = isDark ? theme.colors.dark?.[6] || theme.colors.gray[7] : theme.colors.gray[0];

  // Guard against null config
  if (!config || !config.labels) {
    return null;
  }

  const disabledLabels = config.labels.filter((label) => label.enabled === false);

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
                  {config.labels.length} {t('form.labels')}
                </Badge>
                {onSave && (
                  <Button
                    variant="light"
                    color="blue"
                    onClick={onSave}
                    size="sm"
                    style={{
                      boxShadow: theme.shadows.xs,
                      fontWeight: 600,
                    }}
                  >
                    {t('form.save')}
                  </Button>
                )}
              </Group>
            </Group>

            <Stack gap="md" mt="xs">
              <Group grow align="flex-start">
                <div style={{ flex: 1 }}>
                  <Text size="sm" fw={300} mb={5}>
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
                    <Text size="sm">{config.name}</Text>
                  </Paper>
                </div>

                <Select
                  label={t('form.taskType')}
                  value={config.task || ''}
                  onChange={(value) => onConfigChange({ ...config, task: value || '' })}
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
                />
              </Group>

              {config.fileName && (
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
                    <Text size="sm">{config.fileName}</Text>
                  </Paper>
                </div>
              )}

              <Textarea
                label={t('form.description')}
                value={config.description || ''}
                onChange={(e) => onConfigChange({ ...config, description: e.target.value })}
                placeholder={t('form.descriptionPlaceholder')}
                minRows={2}
              />
            </Stack>
          </Stack>
        </Paper>

        {/* Label Management */}
        <Paper p="lg" radius="md" withBorder style={{ backgroundColor: cardBg }}>
          <Stack gap="md">
            <Group justify="space-between" align="center">
              <Title order={4}>{t('form.labelConfiguration')}</Title>

              {!readOnly && (
                <Tooltip label={t('form.toggleAllLabels')}>
                  <ActionIcon variant="light" color="orange" onClick={handleToggleAllEnabled}>
                    <IconSettings size={16} />
                  </ActionIcon>
                </Tooltip>
              )}
            </Group>

            {disabledLabels.length > 0 && (
              <Alert variant="light" color="orange">
                <Text size="sm">
                  {t('form.labelsDisabledMessage', { count: disabledLabels.length })}
                </Text>
              </Alert>
            )}

            <Divider />

            <ScrollArea.Autosize mah={300}>
              <Stack gap="sm">
                {config.labels.length === 0 ? (
                  <Paper p="xl" radius="md" style={{ backgroundColor: surfaceBg }}>
                    <Text ta="center" c="dimmed">
                      {t('form.noLabelsConfigured')}
                    </Text>
                  </Paper>
                ) : (
                  config.labels.map((label, index) => (
                    <LabelEditor
                      key={`${label.id}-${readOnly ? 'readonly' : 'editable'}`}
                      label={label}
                      index={index}
                      onUpdate={handleUpdateLabel}
                      onToggleEnabled={handleToggleEnabled}
                      isNew={false}
                      showReorderControls={false}
                      readOnly={readOnly}
                    />
                  ))
                )}
              </Stack>
            </ScrollArea.Autosize>
          </Stack>
        </Paper>
      </Stack>
    </ScrollArea.Autosize>
  );
}
