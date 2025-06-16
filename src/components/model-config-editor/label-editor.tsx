import {
  ActionIcon,
  Box,
  Divider,
  Grid,
  Group,
  NumberInput,
  Paper,
  Select,
  Stack,
  Switch,
  Text,
  TextInput,
  Tooltip,
  useComputedColorScheme,
  useMantineTheme,
} from '@mantine/core';
import { IconChevronDown, IconChevronUp, IconGripVertical, IconHelp } from '@tabler/icons-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { ColorPicker } from '@/components/ui/color-picker';
import {
  getAutoSuggestedCategory,
  getCategoryOptions,
  requiresCategorySelection,
} from '@/lib/constants/vehicle-categories';
import type { UIModelLabel } from '@/lib/validator/model';

interface LabelEditorProps {
  label: UIModelLabel;
  onUpdate: (id: string, updates: Partial<UIModelLabel>) => void;
  onToggleEnabled: (id: string) => void;
  isNew?: boolean;
  showReorderControls?: boolean;
  readOnly?: boolean;
  readOnlyName?: boolean;
  readOnlyColor?: boolean;
  hideEnabledToggle?: boolean;
  taskType?: string;
}

export function LabelEditor({
  label,
  onUpdate,
  onToggleEnabled,
  isNew = false,
  showReorderControls = true,
  readOnly = false,
  readOnlyName = false,
  readOnlyColor = false,
  hideEnabledToggle = false,
  taskType,
}: LabelEditorProps) {
  const { t } = useTranslation('models');
  const theme = useMantineTheme();
  const computedColorScheme = useComputedColorScheme();
  const isDark = computedColorScheme === 'dark';
  const [isExpanded, setIsExpanded] = useState(isNew && label.enabled === true);

  const surfaceBg = isDark ? theme.colors.dark?.[7] || theme.colors.gray[8] : theme.white;
  const borderColor = isDark
    ? theme.colors.dark?.[4] || theme.colors.gray[6]
    : theme.colors.gray[3];
  const mutedTextColor = isDark ? theme.colors.gray[5] : theme.colors.gray[6];
  const highlightBorder = isNew
    ? isDark
      ? theme.colors.blue[6]
      : theme.colors.blue[4]
    : borderColor;

  const handleUpdate = (field: keyof UIModelLabel, value: string | number | boolean) => {
    onUpdate(label.id || '', { [field]: value });
  };

  const handleHeaderClick = () => {
    // Only allow expansion if label is enabled or if toggle is hidden (treat as always enabled)
    if (label.enabled === true || hideEnabledToggle) {
      setIsExpanded(!isExpanded);
    }
  };

  console.log('label', label);

  return (
    <Paper
      radius="md"
      withBorder
      style={{
        backgroundColor: surfaceBg,
        borderColor:
          label.enabled === true || hideEnabledToggle
            ? isNew
              ? highlightBorder
              : borderColor
            : theme.colors.gray[5],
        borderWidth: isNew ? '2px' : '1px',
        boxShadow: isNew ? theme.other?.shadows?.md : theme.other?.shadows?.xs,
        opacity: label.enabled === true || hideEnabledToggle ? 1 : 0.7,
        overflow: 'hidden',
        transition: 'all 0.2s ease',
      }}
    >
      {/* Header Row - Always Visible */}
      <Box
        p="sm"
        style={{
          backgroundColor: isDark
            ? theme.colors.dark?.[6] || theme.colors.gray[7]
            : theme.colors.gray[0],
          borderBottom: isExpanded ? `1px solid ${borderColor}` : 'none',
          cursor: label.enabled === true || hideEnabledToggle ? 'pointer' : 'default',
        }}
        onClick={handleHeaderClick}
      >
        <Group justify="space-between" align="center" wrap="nowrap">
          <Group gap="sm" align="center" wrap="nowrap" style={{ flex: 1 }}>
            {showReorderControls && (
              <ActionIcon
                variant="subtle"
                color="gray"
                size="sm"
                style={{ cursor: 'grab' }}
                onClick={(e) => e.stopPropagation()}
              >
                <IconGripVertical size={16} />
              </ActionIcon>
            )}

            <Box
              style={{
                backgroundColor: label.color,
                border: `2px solid ${borderColor}`,
                borderRadius: theme.radius.sm,
                flexShrink: 0,
                height: 24,
                width: 24,
              }}
            />

            <Text
              fw={600}
              size="sm"
              style={{
                color:
                  label.enabled === true || hideEnabledToggle
                    ? isDark
                      ? theme.white
                      : theme.black
                    : mutedTextColor,
                textDecoration:
                  label.enabled === true || hideEnabledToggle ? 'none' : 'line-through',
              }}
            >
              {label.name}
            </Text>
          </Group>

          <Group gap="xs" wrap="nowrap">
            {!readOnly && !hideEnabledToggle && (
              <Tooltip
                label={label.enabled ? t('labelEditor.disableLabel') : t('labelEditor.enableLabel')}
              >
                <Switch
                  checked={label.enabled}
                  onChange={() => {
                    onToggleEnabled(label.id || '');
                    // Collapse when disabling
                    if (label.enabled === true) {
                      setIsExpanded(false);
                    }
                  }}
                  size="sm"
                  color="blue"
                  styles={{
                    track: {
                      cursor: 'pointer',
                    },
                  }}
                  onClick={(e) => e.stopPropagation()}
                />
              </Tooltip>
            )}

            {(label.enabled === true || hideEnabledToggle) && (
              <ActionIcon
                variant="subtle"
                size="sm"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsExpanded(!isExpanded);
                }}
              >
                {isExpanded ? <IconChevronUp size={16} /> : <IconChevronDown size={16} />}
              </ActionIcon>
            )}
          </Group>
        </Group>
      </Box>

      {/* Expanded Details - Only show if enabled or toggle is hidden */}
      {isExpanded && (label.enabled === true || hideEnabledToggle) && (
        <Box p="md">
          <Stack gap="md">
            {/* Name, Color, and Vehicle Category on same row */}
            <Grid gutter="md" align="flex-end">
              {/* Label Name */}
              <Grid.Col
                span={{
                  base: 12,
                  sm:
                    taskType?.startsWith('traffic_statistics') &&
                    requiresCategorySelection(label.name)
                      ? 4
                      : 6,
                }}
              >
                {readOnly || readOnlyName ? (
                  <div>
                    <Text size="sm" fw={500} mb={5}>
                      {t('labelEditor.labelName')}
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
                      <Text size="sm">{label.name}</Text>
                    </Paper>
                  </div>
                ) : (
                  <TextInput
                    label={t('labelEditor.labelName')}
                    value={label.name}
                    onChange={(e) => handleUpdate('name', e.target.value)}
                    size="sm"
                    placeholder={t('labelEditor.labelNamePlaceholder')}
                    styles={{
                      input: {
                        backgroundColor: isDark
                          ? theme.colors.dark?.[6] || theme.colors.gray[7]
                          : theme.colors.gray[0],
                      },
                    }}
                  />
                )}
              </Grid.Col>

              {/* Color Picker */}
              <Grid.Col
                span={{
                  base: 12,
                  sm:
                    taskType?.startsWith('traffic_statistics') &&
                    requiresCategorySelection(label.name)
                      ? 4
                      : 6,
                }}
              >
                {readOnly || readOnlyColor ? (
                  <div>
                    <Text size="sm" fw={500} mb={5}>
                      {t('labelEditor.color')}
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
                      <Group gap="xs">
                        <Box
                          style={{
                            backgroundColor: label.color,
                            border: `2px solid ${borderColor}`,
                            borderRadius: theme.radius.sm,
                            flexShrink: 0,
                            height: 20,
                            width: 20,
                          }}
                        />
                        <Text size="sm">{label.color}</Text>
                      </Group>
                    </Paper>
                  </div>
                ) : (
                  <ColorPicker
                    label={t('labelEditor.color')}
                    value={label.color || '#1890ff'}
                    onChange={(color) => handleUpdate('color', color)}
                    disabled={false}
                  />
                )}
              </Grid.Col>

              {/* Vehicle Category Selection - Only for traffic statistics and non-basic vehicles */}
              {taskType?.startsWith('traffic_statistics') &&
                requiresCategorySelection(label.name) && (
                  <Grid.Col span={{ base: 12, sm: 4 }}>
                    <Select
                      label={t('labelEditor.vehicleCategory')}
                      value={label.vehicleCategory || getAutoSuggestedCategory(label.name) || ''}
                      onChange={(value) => {
                        // Store the vehicle category selection without modifying the label name
                        // This can be used later when saving/processing the data
                        if (value !== null) {
                          handleUpdate('vehicleCategory', value);
                        }
                      }}
                      data={getCategoryOptions(t)}
                      size="sm"
                      placeholder={t('labelEditor.selectCategory')}
                      disabled={readOnly}
                      styles={{
                        input: {
                          backgroundColor: isDark
                            ? theme.colors.dark?.[6] || theme.colors.gray[7]
                            : theme.colors.gray[0],
                          fontSize: '14px',
                          // Force same height as TextInput sm
                          height: 46,
                          paddingLeft: '12px',
                          paddingRight: '32px',
                        },
                        label: {
                          fontSize: '14px',
                          fontWeight: 500,
                          marginBottom: '4px',
                        },
                      }}
                    />
                  </Grid.Col>
                )}
            </Grid>

            <Divider />

            {/* Threshold Settings */}
            <Box>
              <Group gap="xs" mb="sm">
                <Text size="sm" fw={600}>
                  {t('labelEditor.detectionSettings')}
                </Text>
                <Tooltip label={t('labelEditor.detectionSettingsTooltip')} position="top">
                  <ActionIcon variant="subtle" size="xs" color={mutedTextColor}>
                    <IconHelp size={14} />
                  </ActionIcon>
                </Tooltip>
              </Group>

              <Grid gutter="md">
                <Grid.Col span={{ base: 12, sm: 3, xs: 6 }}>
                  <NumberInput
                    label={t('labelEditor.confidence')}
                    description={t('labelEditor.confidenceDescription')}
                    value={label.confidence !== undefined ? label.confidence : 0.5}
                    onChange={(value) =>
                      handleUpdate('confidence', value !== undefined ? value : 0.5)
                    }
                    min={0}
                    max={1}
                    step={0.05}
                    decimalScale={2}
                    size="sm"
                    styles={{
                      input: {
                        backgroundColor: isDark
                          ? theme.colors.dark?.[6] || theme.colors.gray[7]
                          : theme.colors.gray[0],
                      },
                    }}
                    rightSection={
                      <Tooltip label={t('labelEditor.confidenceTooltip')}>
                        <ActionIcon variant="subtle" size="xs" color={mutedTextColor}>
                          <IconHelp size={12} />
                        </ActionIcon>
                      </Tooltip>
                    }
                  />
                </Grid.Col>

                <Grid.Col span={{ base: 12, sm: 3, xs: 6 }}>
                  <NumberInput
                    label={t('labelEditor.minWidth')}
                    description={t('labelEditor.pixels')}
                    value={label.widthThreshold !== undefined ? label.widthThreshold : 32}
                    onChange={(value) =>
                      handleUpdate('widthThreshold', value !== undefined ? value : 32)
                    }
                    min={0}
                    max={1000}
                    size="sm"
                    styles={{
                      input: {
                        backgroundColor: isDark
                          ? theme.colors.dark?.[6] || theme.colors.gray[7]
                          : theme.colors.gray[0],
                      },
                    }}
                  />
                </Grid.Col>

                <Grid.Col span={{ base: 12, sm: 3, xs: 6 }}>
                  <NumberInput
                    label={t('labelEditor.minHeight')}
                    description={t('labelEditor.pixels')}
                    value={label.heightThreshold !== undefined ? label.heightThreshold : 32}
                    onChange={(value) =>
                      handleUpdate('heightThreshold', value !== undefined ? value : 32)
                    }
                    min={0}
                    max={1000}
                    size="sm"
                    styles={{
                      input: {
                        backgroundColor: isDark
                          ? theme.colors.dark?.[6] || theme.colors.gray[7]
                          : theme.colors.gray[0],
                      },
                    }}
                  />
                </Grid.Col>

                <Grid.Col span={{ base: 12, sm: 3, xs: 6 }}>
                  <NumberInput
                    label={t('labelEditor.minArea')}
                    description={t('labelEditor.squarePixels')}
                    value={label.areaThreshold !== undefined ? label.areaThreshold : 0}
                    onChange={(value) =>
                      handleUpdate('areaThreshold', value !== undefined ? value : 0)
                    }
                    min={0}
                    max={100000}
                    size="sm"
                    styles={{
                      input: {
                        backgroundColor: isDark
                          ? theme.colors.dark?.[6] || theme.colors.gray[7]
                          : theme.colors.gray[0],
                      },
                    }}
                  />
                </Grid.Col>
              </Grid>
            </Box>
          </Stack>
        </Box>
      )}
    </Paper>
  );
}
