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

  return (
    <Paper
      radius="md"
      withBorder
      style={{
        backgroundColor: surfaceBg,
        borderColor: (label.enabled === true || hideEnabledToggle) ? (isNew ? highlightBorder : borderColor) : theme.colors.gray[5],
        borderWidth: isNew ? '2px' : '1px',
        boxShadow: isNew ? theme.other?.shadows?.md : theme.other?.shadows?.xs,
        opacity: (label.enabled === true || hideEnabledToggle) ? 1 : 0.7,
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
          cursor: (label.enabled === true || hideEnabledToggle) ? 'pointer' : 'default',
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
                color: (label.enabled === true || hideEnabledToggle) ? (isDark ? theme.white : theme.black) : mutedTextColor,
                textDecoration: (label.enabled === true || hideEnabledToggle) ? 'none' : 'line-through',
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
                  checked={label.enabled === true}
                  onChange={(e) => {
                    e.stopPropagation();
                    onToggleEnabled(label.id || '');
                    // Collapse when disabling
                    if (label.enabled) {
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
              <Grid.Col span={{ base: 12, sm: taskType?.startsWith('trafficStatistics') && !['機車', '小型車', '大型車'].includes(label.name) ? 4 : 8 }}>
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
              <Grid.Col span={{ base: 12, sm: taskType?.startsWith('trafficStatistics') && !['機車', '小型車', '大型車'].includes(label.name) ? 4 : 4 }}>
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
                    disabled={label.enabled !== true}
                  />
                )}
              </Grid.Col>
              
              {/* Vehicle Category Selection - Only for traffic statistics and special labels */}
              {taskType?.startsWith('trafficStatistics') && 
               !['機車', '小型車', '大型車'].includes(label.name) && (
                <Grid.Col span={{ base: 12, sm: 4 }}>
                  <Select
                    label={t('labelEditor.vehicleCategory')}
                    value={(() => {
                      const hasPrefix = label.name.includes('-');
                      if (!hasPrefix) return '';
                      const prefix = label.name.split('-')[0];
                      return prefix === '特種車' ? 'special' : 
                             prefix === '施工車輛' ? 'construction' : '';
                    })()}
                    onChange={(value) => {
                      if (value === null) return;
                      
                      const labelName = label.name || '';
                      if (!labelName) return;
                      
                      // Extract base name
                      let baseName = labelName;
                      if (labelName.includes('-')) {
                        const parts = labelName.split('-');
                        baseName = parts.slice(1).join('-') || parts[0];
                      }
                      
                      // Update name with new category
                      let newName = baseName;
                      if (value === 'special') {
                        newName = `特種車-${baseName}`;
                      } else if (value === 'construction') {
                        newName = `施工車輛-${baseName}`;
                      }
                      
                      handleUpdate('name', newName);
                    }}
                    data={[
                      { label: t('models:recipeCreation.noCategory', '無分類 (No Category)'), value: '' },
                      { label: t('models:recipeCreation.specialVehicle', '特種車 (Special Vehicle)'), value: 'special' },
                      { label: t('models:recipeCreation.constructionVehicle', '施工車輛 (Construction Vehicle)'), value: 'construction' },
                    ]}
                    size="sm"
                    placeholder={t('labelEditor.selectCategory')}
                    disabled={readOnly}
                    styles={{
                      input: {
                        backgroundColor: isDark
                          ? theme.colors.dark?.[6] || theme.colors.gray[7]
                          : theme.colors.gray[0],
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
