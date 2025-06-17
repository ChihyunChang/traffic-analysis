import {
  Badge,
  Box,
  Card,
  Divider,
  Grid,
  Group,
  Paper,
  ScrollArea,
  Stack,
  Text,
  useMantineTheme,
} from '@mantine/core';
import { useTranslation } from 'react-i18next';

import { Icons } from '@/components/icons';
import { getBaseTaskType, MODEL_TASK_TYPES } from '@/lib/constants/task-types';
import { getTaskTypeColor } from '@/lib/utils';
import type { Recipe } from '@/types/recipe';

interface TaskRecipeModelTabProps {
  recipe: Recipe;
}

export function TaskRecipeModelTab({ recipe }: TaskRecipeModelTabProps) {
  const { t } = useTranslation(['recipes']);
  const theme = useMantineTheme();

  return (
    <Stack gap="lg">
      <Grid gutter="lg">
        {/* Model Information */}
        <Grid.Col span={{ base: 12, lg: 5 }}>
          <Card withBorder p="lg" h="552px">
            <Stack gap="md" h="100%">
              <Group gap="sm">
                <Icons.Brain size={24} />
                <div style={{ flex: 1 }}>
                  <Text fw={500} size="lg">
                    {recipe.modelConfig && 'name' in recipe.modelConfig
                      ? ((recipe.modelConfig as Record<string, unknown>).name as string)
                      : recipe.modelName || 'Traffic Vehicle Detector'}
                  </Text>
                  <Text size="sm" c="dimmed">
                    {getBaseTaskType(recipe.taskType) === MODEL_TASK_TYPES.TRAFFIC_STATISTICS
                      ? 'Traffic Analysis Model'
                      : 'Detection Model'}
                  </Text>
                </div>
                <Badge size="sm" color="green" variant="dot">
                  {t('recipes:modelConfig.active')}
                </Badge>
              </Group>

              <Divider />

              <Stack gap="xs">
                <div>
                  <Text size="sm" c="dimmed">
                    {t('recipes:labels.taskType')}
                  </Text>
                  <Badge
                    color={getTaskTypeColor(recipe.taskType)}
                    variant="light"
                    size="lg"
                    mt={4}
                  >
                    {t(`recipes:taskTypes.${recipe.taskType}`)}
                  </Badge>
                </div>

                {recipe.modelConfig?.labels && recipe.modelConfig.labels.length > 0 && (
                  <div>
                    <Text size="sm" c="dimmed">
                      {t('recipes:modelConfig.detectionLabels')}
                    </Text>
                    <Group gap="xs" mt={4}>
                      {recipe.modelConfig.labels.map((label) => (
                        <Badge
                          key={label.id}
                          leftSection={
                            <Box
                              style={{
                                backgroundColor: label.color,
                                borderRadius: '50%',
                                height: 8,
                                width: 8,
                              }}
                            />
                          }
                        >
                          {label.name}
                        </Badge>
                      ))}
                    </Group>
                  </div>
                )}
              </Stack>
            </Stack>
          </Card>
        </Grid.Col>

        {/* Detection Configuration */}
        <Grid.Col span={{ base: 12, lg: 7 }}>
          <Card withBorder p="lg" h="552px" style={{ display: 'flex', flexDirection: 'column' }}>
            <Stack gap="md" h="100%" style={{ display: 'flex', flexDirection: 'column' }}>
              <div>
                <Text fw={600} size="lg">
                  {t('recipes:modelConfig.detectionConfiguration')}
                </Text>
                <Text size="sm" c="dimmed">
                  {getBaseTaskType(recipe.taskType) === MODEL_TASK_TYPES.TRAFFIC_STATISTICS
                    ? 'Vehicle detection parameters'
                    : 'Object detection settings'}
                </Text>
              </div>

              <Divider />

              {recipe.modelConfig?.labels && recipe.modelConfig.labels.length > 0 ? (
                <ScrollArea h="100%" offsetScrollbars scrollbarSize={6} style={{ flex: 1 }}>
                  <Stack gap="md" pr="xs">
                    {recipe.modelConfig.labels.map((label, index) => (
                      <Paper key={label.id || `label-${index}`} p="md" radius="md" withBorder>
                        <Group gap="md" wrap="nowrap">
                          <Box
                            style={{
                              alignItems: 'center',
                              backgroundColor: label.color,
                              borderRadius: theme.radius.sm,
                              display: 'flex',
                              flexShrink: 0,
                              height: 40,
                              justifyContent: 'center',
                              width: 40,
                            }}
                          >
                            <Icons.Car size={20} color="white" />
                          </Box>

                          <div style={{ flex: 1 }}>
                            <Group gap="xs" align="center">
                              <Text fw={500} size="md">
                                {label.name}
                              </Text>
                            </Group>
                            <Group gap="lg" mt="xs" wrap="wrap">
                              <Group gap="xs">
                                <Icons.Target size={14} style={{ opacity: 0.6 }} />
                                <Text size="sm" c="dimmed">
                                  Confidence: {((label.confidence || 0.75) * 100).toFixed(0)}%
                                </Text>
                              </Group>
                              <Group gap="xs">
                                <Icons.Dimensions size={14} style={{ opacity: 0.6 }} />
                                <Text size="sm" c="dimmed">
                                  Width: {label.width_threshold || 32}px
                                </Text>
                              </Group>
                              <Group gap="xs">
                                <Icons.Dimensions size={14} style={{ opacity: 0.6 }} />
                                <Text size="sm" c="dimmed">
                                  Height: {label.height_threshold || 32}px
                                </Text>
                              </Group>
                              {label.area_threshold && (
                                <Group gap="xs">
                                  <Icons.Square size={14} style={{ opacity: 0.6 }} />
                                  <Text size="sm" c="dimmed">
                                    Area: {label.area_threshold}px²
                                  </Text>
                                </Group>
                              )}
                            </Group>
                          </div>
                        </Group>
                      </Paper>
                    ))}
                  </Stack>
                </ScrollArea>
              ) : (
                <Stack align="center" justify="center" h="100%" style={{ flex: 1 }}>
                  <Icons.Brain size={64} style={{ opacity: 0.3 }} />
                  <Text size="lg" fw={500} c="dimmed" ta="center">
                    {t('recipes:modelConfig.noLabelsConfigured')}
                  </Text>
                  <Text size="sm" c="dimmed" ta="center" style={{ maxWidth: '400px' }}>
                    {t('recipes:modelConfig.noLabelsDescription')}
                  </Text>
                </Stack>
              )}
            </Stack>
          </Card>
        </Grid.Col>
      </Grid>
    </Stack>
  );
}