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
import { getTaskTypeColor } from '@/lib/utils';
import type { Recipe } from '@/types/recipe';

interface TaskRecipeModelTabProps {
  recipe: Recipe;
}

export function TaskRecipeModelTab({ recipe }: TaskRecipeModelTabProps) {
  const { t } = useTranslation(['recipes', 'models']);
  const theme = useMantineTheme();

  return (
    <Stack gap="lg">
      <Grid gutter="lg">
        {/* Model Information */}
        <Grid.Col span={{ base: 12, lg: 4 }}>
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
                  {/* <Text size="sm" c="dimmed">
                    {getBaseTaskType(recipe.taskType) === MODEL_TASK_TYPES.TRAFFIC_STATISTICS
                      ? 'Traffic Analysis Model'
                      : 'Detection Model'}
                  </Text> */}
                </div>
              </Group>

              <Divider />

              <Stack gap="xs">
                <div>
                  <Text size="sm" c="dimmed">
                    {t('recipes:labels.taskType')}
                  </Text>
                  <Badge color={getTaskTypeColor(recipe.taskType)} variant="light" size="lg" mt={4}>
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

                {/* Advanced Settings */}
                {recipe.params && (
                  <>
                    {recipe.params.frame_step && (
                      <div>
                        <Text size="sm" c="dimmed">
                          {t('models:recipeCreation.frameFrequency')}
                        </Text>
                        <Text size="sm" fw={500} mt={4}>
                          {recipe.params.frame_step} {t('models:recipeCreation.frameStepUnit')}
                        </Text>
                      </div>
                    )}

                    {recipe.params.determination_method && (
                      <div>
                        <Text size="sm" c="dimmed">
                          {t('recipes:region.detectionPoint')}
                        </Text>
                        <Text size="sm" fw={500} mt={4}>
                          {recipe.params.determination_method === 'center'
                            ? t('recipes:region.detectionPointCenter')
                            : recipe.params.determination_method === 'bottom_center'
                              ? t('recipes:region.detectionPointBottomCenter')
                              : recipe.params.determination_method === 'any_corner_point'
                                ? t('recipes:region.detectionPointAnyCorner')
                                : recipe.params.determination_method}
                        </Text>
                      </div>
                    )}
                  </>
                )}
              </Stack>
            </Stack>
          </Card>
        </Grid.Col>

        {/* Detection Configuration */}
        <Grid.Col span={{ base: 12, lg: 8 }}>
          <Card withBorder p="lg" h="552px" style={{ display: 'flex', flexDirection: 'column' }}>
            <Stack gap="md" h="100%" style={{ display: 'flex', flexDirection: 'column' }}>
              <div>
                <Text fw={600} size="lg">
                  {t('recipes:modelConfig.detectionConfiguration')}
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
                            <Group gap="md" mt="xs" wrap="wrap">
                              <Group gap="xs">
                                <Icons.Target size={14} style={{ opacity: 0.6 }} />
                                <Text size="sm" c="dimmed">
                                  {t('models:labelEditor.confidence')}:{' '}
                                  {(label.confidence ?? 0.75).toFixed(2)}
                                </Text>
                              </Group>
                              <Group gap="xs">
                                <Icons.Dimensions size={14} style={{ opacity: 0.6 }} />
                                <Text size="sm" c="dimmed">
                                  {t('models:labelEditor.minWidth')}: {label.width_threshold ?? 32}
                                  px
                                </Text>
                              </Group>
                              <Group gap="xs">
                                <Icons.Dimensions size={14} style={{ opacity: 0.6 }} />
                                <Text size="sm" c="dimmed">
                                  {t('models:labelEditor.minHeight')}:{' '}
                                  {label.height_threshold ?? 32}px
                                </Text>
                              </Group>
                              {label.area_threshold !== undefined && (
                                <Group gap="xs">
                                  <Icons.Square size={14} style={{ opacity: 0.6 }} />
                                  <Text size="sm" c="dimmed">
                                    {t('models:labelEditor.minArea')}: {label.area_threshold}px²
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
