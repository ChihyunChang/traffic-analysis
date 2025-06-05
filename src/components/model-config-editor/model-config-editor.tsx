import {
  ActionIcon,
  Alert,
  Badge,
  Box,
  Button,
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
  Tooltip,
  useComputedColorScheme,
  useMantineTheme,
} from "@mantine/core";
import {
  IconSettings,
} from "@tabler/icons-react";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";

import type { ModelConfig, ModelLabel } from "@/types/model";

import { LabelEditor } from "./label-editor";

interface ModelConfigEditorProps {
  config: ModelConfig | null;
  onConfigChange: (config: ModelConfig) => void;
  onSave?: () => void;
  disableTaskType?: boolean;
}

export function ModelConfigEditor({
  config,
  onConfigChange,
  onSave,
  disableTaskType = false,
}: ModelConfigEditorProps) {
  const { t } = useTranslation(["models", "common"]);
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

  const enabledLabels = config.labels.filter(
    (label) => label.enabled !== false
  );
  const disabledLabels = config.labels.filter(
    (label) => label.enabled === false
  );

  return (
    <Stack gap="xl" style={{ marginTop: theme.spacing.md }}>
      {/* Model Information */}
      <Paper 
        p="lg" 
        radius="md" 
        withBorder 
        style={{ 
          backgroundColor: cardBg
        }}
      >
        <Stack gap="md">
          <Group justify="space-between" align="center">
            <Title order={4}>
              {t("form.modelConfiguration")}
            </Title>
            
            <Group gap="xs">
              <Badge 
                variant="light" 
                color={
                  config.task === 'trafficStatistics' ? 'blue' : 
                  config.task === 'trainDetection' ? 'green' : 
                  'gray'
                } 
                size="lg"
              >
                {config.task === 'trafficStatistics' ? t('common:taskType.trafficStatistics') : 
                 config.task === 'trainDetection' ? t('common:taskType.trainDetection') : 
                 config.task || "object_detection"}
              </Badge>
              <Badge variant="outline" color="gray">
                {config.labels.length} {t("form.labels")}
              </Badge>
              <Badge variant="outline" color="green">
                {enabledLabels.length} {t("form.enabled")}
              </Badge>
              {onSave && (
                <Button 
                  variant="light" 
                  color="blue" 
                  onClick={onSave}
                  size="sm"
                  style={{
                    boxShadow: theme.shadows.xs,
                    fontWeight: 600
                  }}
                >
                  {t("form.save")}
                </Button>
              )}
            </Group>
          </Group>

          <Stack gap="md" mt="xs">
            <Group grow align="flex-start">
              <TextInput
                label={t("form.modelName")}
                value={config.name}
                onChange={(e) =>
                  onConfigChange({ ...config, name: e.target.value })
                }
              />

              <Select
                label={t("form.taskType")}
                value={config.task}
                onChange={(value) =>
                  onConfigChange({ ...config, task: value || '' })
                }
                data={[
                  { label: t('common:taskType.trafficStatistics'), value: 'trafficStatistics' },
                  { label: t('common:taskType.trainDetection'), value: 'trainDetection' },
                ]}
                placeholder={t("form.selectTaskType")}
                allowDeselect={false}
                disabled={disableTaskType}
              />
            </Group>

            <Textarea
              label={t("form.description")}
              value={config.description || ""}
              onChange={(e) =>
                onConfigChange({ ...config, description: e.target.value })
              }
              placeholder={t("form.descriptionPlaceholder")}
              minRows={2}
            />
          </Stack>
        </Stack>
      </Paper>

      {/* Label Management */}
      <Paper p="lg" radius="md" withBorder style={{ backgroundColor: cardBg }}>
        <Stack gap="md">
          <Group justify="space-between" align="center">
            <Title order={4}>{t("form.labelConfiguration")}</Title>

            <Tooltip label={t("form.toggleAllLabels")}>
              <ActionIcon
                variant="light"
                color="orange"
                onClick={handleToggleAllEnabled}
              >
                <IconSettings size={16} />
              </ActionIcon>
            </Tooltip>
          </Group>

          {disabledLabels.length > 0 && (
            <Alert variant="light" color="orange">
              <Text size="sm">
                {t("form.labelsDisabledMessage", { count: disabledLabels.length })}
              </Text>
            </Alert>
          )}

          <Divider />

          <ScrollArea.Autosize mah={500}>
            <Stack gap="sm">
              {config.labels.length === 0 ? (
                <Paper
                  p="xl"
                  radius="md"
                  style={{ backgroundColor: surfaceBg }}
                >
                  <Text ta="center" c="dimmed">
                    {t("form.noLabelsConfigured")}
                  </Text>
                </Paper>
              ) : (
                config.labels.map((label, index) => (
                  <LabelEditor
                    key={label.id}
                    label={label}
                    index={index}
                    onUpdate={handleUpdateLabel}
                    onToggleEnabled={handleToggleEnabled}
                    isNew={false}
                    showReorderControls={false}
                  />
                ))
              )}
            </Stack>
          </ScrollArea.Autosize>
        </Stack>
      </Paper>
    </Stack>
  );
}
