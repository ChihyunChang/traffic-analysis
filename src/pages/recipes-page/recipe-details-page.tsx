import type { MantineTheme } from '@mantine/core';
import {
  ActionIcon,
  Badge,
  Box,
  Button,
  Card,
  Center,
  Container,
  Divider,
  Grid,
  Group,
  Loader,
  Paper,
  ScrollArea,
  Stack,
  Tabs,
  Text,
  Title,
  Tooltip,
  useComputedColorScheme,
  useMantineTheme,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Arrow,
  Group as KonvaGroup,
  Image as KonvaImage,
  Layer,
  Line,
  Rect,
  Stage,
  Text as KonvaText,
} from 'react-konva';
import { useNavigate, useParams } from 'react-router-dom';

import { Icons } from '@/components/icons';
import { ConfirmationDialog } from '@/components/ui';
import { useAuthenticatedImage } from '@/hooks/use-authenticated-image';
import { getBaseTaskType, MODEL_TASK_TYPES } from '@/lib/constants/task-types';
import { formatDateTime, formatRelativeTime } from '@/lib/display-utils';
import { useDeleteRecipe, useExportRecipe, useRecipe } from '@/lib/queries/recipe';
import { Can } from '@/lib/rbac';
import { getRegionColor } from '@/lib/theme-utils';
import { getTaskTypeColor, getTaskTypeLabel } from '@/lib/utils';
import type { Point, RecipeResponse, Region } from '@/lib/validator/recipe';

// Helper function to get bounding box from points
function getBoundingBox(points: Array<{ x: number; y: number }> | undefined) {
  if (!points || points.length === 0) {
    return null;
  }
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  return {
    x1: Math.min(...xs),
    x2: Math.max(...xs),
    y1: Math.min(...ys),
    y2: Math.max(...ys),
  };
}

// Canvas visualization component
function RegionVisualization({ recipe, theme }: { recipe: RecipeResponse; theme: MantineTheme }) {
  const { t } = useTranslation(['recipes']);
  const [hoveredRegion, setHoveredRegion] = useState<string | null>(null);

  // Fixed canvas dimensions - same as region setup step
  const CANVAS_WIDTH = 720;
  const CANVAS_HEIGHT = 480;

  // Load the image directly from the extractedFrame URL
  const [frameImage, imageStatus] = useAuthenticatedImage(recipe.extractedFrame || '');

  // Calculate scale factors for reverse transformation
  // Get actual image dimensions from loaded image
  const [coordScaleX, setCoordScaleX] = useState(1);
  const [coordScaleY, setCoordScaleY] = useState(1);
  
  React.useEffect(() => {
    if (frameImage) {
      const actualWidth = frameImage.width;
      const actualHeight = frameImage.height;
      // Reverse scale factors: divide by scale to convert from actual to display
      setCoordScaleX(CANVAS_WIDTH / actualWidth);
      setCoordScaleY(CANVAS_HEIGHT / actualHeight);
    }
  }, [frameImage]);

  // Get center point of a region
  const getRegionCenter = (region: Region | undefined) => {
    if (!region || !region.points || region.points.length === 0) return null;
    const sumX = region.points.reduce((sum: number, p: Point) => sum + p.x, 0);
    const sumY = region.points.reduce((sum: number, p: Point) => sum + p.y, 0);
    return {
      x: sumX / region.points.length,
      y: sumY / region.points.length,
    };
  };

  return (
    <Box>
      <Stage
        width={CANVAS_WIDTH}
        height={CANVAS_HEIGHT}
        style={{
          backgroundColor: theme.white,
          borderRadius: theme.radius.md,
          boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)',
        }}
      >
        <Layer>
          {/* Background - either image or placeholder */}
          {frameImage ? (
            <KonvaImage
              image={frameImage}
              width={CANVAS_WIDTH}
              height={CANVAS_HEIGHT}
              x={0}
              y={0}
            />
          ) : (
            <>
              <Line
                points={[0, 0, CANVAS_WIDTH, 0, CANVAS_WIDTH, CANVAS_HEIGHT, 0, CANVAS_HEIGHT]}
                closed
                fill="#f5f5f5"
                stroke="#e0e0e0"
                strokeWidth={1}
              />
              <KonvaText
                x={CANVAS_WIDTH / 2}
                y={CANVAS_HEIGHT / 2}
                text={imageStatus === 'failed' ? 'Failed to load image' : 'No image available'}
                fontSize={16}
                fill="#999"
                align="center"
                verticalAlign="middle"
                offsetX={100}
                offsetY={8}
              />
            </>
          )}

          {/* Draw regions for all tasks including train detection */}
          {recipe.regions && recipe.regions.length > 0 ? (
            // Draw regions as polygons
            recipe.regions.map((region) => {
              const points = region.points.flatMap((p) => [p.x * coordScaleX, p.y * coordScaleY]);
              const isTrainDetection =
                getBaseTaskType(recipe.taskType) === MODEL_TASK_TYPES.TRAIN_DETECTION;
              const regionColor =
                region.color || (isTrainDetection ? theme.colors.orange[5] : theme.colors.blue[5]);

              return (
                <React.Fragment key={region.id}>
                  <Line
                    points={points}
                    closed
                    fill={regionColor + '20'}
                    stroke={regionColor}
                    strokeWidth={hoveredRegion === region.id ? 4 : 2.5}
                    opacity={hoveredRegion && hoveredRegion !== region.id ? 0.5 : 1}
                    onMouseEnter={() => setHoveredRegion(region.id)}
                    onMouseLeave={() => setHoveredRegion(null)}
                    shadowBlur={hoveredRegion === region.id ? 8 : 0}
                    shadowColor={regionColor}
                    shadowOpacity={0.3}
                  />

                  {/* Train direction labels for train detection */}
                  {isTrainDetection &&
                    recipe.trainDirections &&
                    recipe.points &&
                    recipe.points.length > 0 &&
                    (() => {
                      const scaledPoints = recipe.points.map(p => ({
                        x: p.x * coordScaleX,
                        y: p.y * coordScaleY
                      }));
                      const bbox = getBoundingBox(scaledPoints);
                      return (
                        bbox && (
                          <>
                            {/* Left/Upper bound label */}
                            <KonvaGroup>
                              <Rect
                                x={bbox.x1 + 10}
                                y={bbox.y1 + (bbox.y2 - bbox.y1) / 2 - 20}
                                width={100}
                                height={40}
                                fill={
                                  recipe.trainDirections.upperbound === 'upward'
                                    ? theme.colors.blue[6]
                                    : theme.colors.green[6]
                                }
                                stroke={
                                  recipe.trainDirections.upperbound === 'upward'
                                    ? theme.colors.blue[8]
                                    : theme.colors.green[8]
                                }
                                strokeWidth={2}
                                cornerRadius={8}
                              />
                              <KonvaText
                                x={bbox.x1 + 10}
                                y={bbox.y1 + (bbox.y2 - bbox.y1) / 2 - 8}
                                width={100}
                                align="center"
                                text={
                                  recipe.trainDirections.upperbound === 'upward'
                                    ? t('recipes:region.upward')
                                    : t('recipes:region.downward')
                                }
                                fontSize={16}
                                fontFamily="Arial"
                                fill="white"
                                fontStyle="bold"
                              />
                            </KonvaGroup>
                            {/* Right/Lower bound label */}
                            <KonvaGroup>
                              <Rect
                                x={bbox.x2 - 110}
                                y={bbox.y1 + (bbox.y2 - bbox.y1) / 2 - 20}
                                width={100}
                                height={40}
                                fill={
                                  recipe.trainDirections.lowerbound === 'upward'
                                    ? theme.colors.blue[6]
                                    : theme.colors.green[6]
                                }
                                stroke={
                                  recipe.trainDirections.lowerbound === 'upward'
                                    ? theme.colors.blue[8]
                                    : theme.colors.green[8]
                                }
                                strokeWidth={2}
                                cornerRadius={8}
                              />
                              <KonvaText
                                x={bbox.x2 - 110}
                                y={bbox.y1 + (bbox.y2 - bbox.y1) / 2 - 8}
                                width={100}
                                align="center"
                                text={
                                  recipe.trainDirections.lowerbound === 'upward'
                                    ? t('recipes:region.upward')
                                    : t('recipes:region.downward')
                                }
                                fontSize={16}
                                fontFamily="Arial"
                                fill="white"
                                fontStyle="bold"
                              />
                            </KonvaGroup>
                          </>
                        )
                      );
                    })()}
                </React.Fragment>
              );
            })
          ) : (
            // No regions - this shouldn't happen but handle gracefully
            <KonvaText
              x={CANVAS_WIDTH / 2}
              y={CANVAS_HEIGHT / 2}
              text="No regions defined"
              fontSize={16}
              fill="#999"
              align="center"
              verticalAlign="middle"
              offsetX={60}
              offsetY={8}
            />
          )}

          {/* Draw connections */}
          {recipe.connections &&
            recipe.connections.length > 0 &&
            recipe.regions &&
            recipe.regions.length > 0 &&
            recipe.connections.map((conn) => {
              const sourceRegion = recipe?.regions.find((r) => r.id === conn.sourceId);
              const destRegion = recipe?.regions.find((r) => r.id === conn.destinationId);

              const sourceCenter = getRegionCenter(sourceRegion);
              const destCenter = getRegionCenter(destRegion);

              if (!sourceCenter || !destCenter) return null;

              return (
                <Arrow
                  key={conn.id}
                  points={[
                    sourceCenter.x * coordScaleX,
                    sourceCenter.y * coordScaleY,
                    destCenter.x * coordScaleX,
                    destCenter.y * coordScaleY,
                  ]}
                  pointerLength={12}
                  pointerWidth={12}
                  fill={theme.colors.green[6]}
                  stroke={theme.colors.green[6]}
                  strokeWidth={2.5}
                  dash={[8, 4]}
                  opacity={0.8}
                />
              );
            })}
        </Layer>
      </Stage>
    </Box>
  );
}

export function RecipeDetailsPage() {
  const { t, i18n } = useTranslation(['recipes', 'common', 'models']);
  const { recipeId } = useParams<{ recipeId: string }>();
  const navigate = useNavigate();
  const theme = useMantineTheme();
  const computedColorScheme = useComputedColorScheme();
  const isDark = computedColorScheme === 'dark';
  const [activeTab, setActiveTab] = useState<string | null>('regions');
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  // Export recipe hook
  const exportRecipe = useExportRecipe();
  const deleteRecipeMutation = useDeleteRecipe();

  // State to track if we're deleting
  const [isDeleting, setIsDeleting] = useState(false);

  // Get recipe from API
  const { data: recipe, isLoading, error } = useRecipe(recipeId ?? '', {
    // Disable query when deleting to prevent errors
    enabled: !isDeleting,
  });

  const handleBack = () => {
    navigate('/recipes');
  };

  const handleEdit = () => {
    navigate(`/recipes/${recipeId}/edit`);
  };

  const handleDelete = () => {
    setShowDeleteModal(true);
  };

  const confirmDeleteRecipe = async () => {
    if (!recipeId) return;

    // Set deleting state to disable the query
    setIsDeleting(true);
    
    try {
      await deleteRecipeMutation.mutateAsync(recipeId);
      notifications.show({
        color: 'green',
        message: t('recipes:notifications.deleteSuccessMessage'),
        title: t('recipes:notifications.deleteSuccess'),
      });
      // Navigate and replace history to prevent back navigation to deleted recipe
      navigate('/recipes', { replace: true });
    } catch {
      notifications.show({
        color: 'red',
        message: t('recipes:notifications.deleteError'),
        title: t('common:error'),
      });
      // Reset deleting state if delete fails
      setIsDeleting(false);
    } finally {
      setShowDeleteModal(false);
    }
  };

  const handleExportRecipe = () => {
    if (recipeId) {
      exportRecipe.mutate(recipeId);
    }
  };

  const renderRegionsTab = () => {
    if (!recipe) return null;
    // const getRoadTypeIcon = (roadType?: string) => {
    //   switch (roadType) {
    //     case "straight":
    //       return <Icons.ArrowRight size={20} />;
    //     case "tJunction":
    //       return <Icons.Route2 size={20} />;
    //     case "crossroads":
    //       return <Icons.Plus size={20} />;
    //     default:
    //       return <Icons.Route size={20} />;
    //   }
    // };

    const getRoadTypeName = (roadType?: string) => {
      switch (roadType) {
        case 'straight':
          return t('recipes:labels.straight');
        case 'tJunction':
          return t('recipes:labels.tJunction');
        case 'crossroads':
          return t('recipes:labels.crossroads');
        default:
          return t('recipes:labels.unknown');
      }
    };

    // Get the road type from the recipe level
    const roadType =
      'roadType' in recipe && typeof recipe === 'object'
        ? ((recipe as Record<string, unknown>).roadType as string | undefined)
        : undefined;

    return (
      <Grid gutter="lg">
        {/* Region Visualization */}
        <Grid.Col span={{ base: 12, lg: 8 }}>
          <Card
            p={0}
            radius="lg"
            withBorder
            style={{
              display: 'flex',
              flexDirection: 'column',
              height: '580px',
              overflow: 'hidden',
            }}
          >
            <Box
              p="lg"
              style={{
                backgroundColor: isDark
                  ? theme.colors.dark?.[8] || theme.colors.gray[9]
                  : theme.colors.gray[0],
                borderBottom: `1px solid ${isDark ? theme.colors.dark?.[5] || theme.colors.gray[7] : theme.colors.gray[2]}`,
              }}
            >
              <Group justify="space-between">
                <div>
                  <Title order={4}>{t('recipes:labels.regionConfiguration')}</Title>
                </div>
                <Group gap="xs">
                  {roadType && (
                    <Badge
                      size="lg"
                      variant="light"
                      color="orange"
                      leftSection={<Icons.Route2 size={14} />}
                    >
                      {getRoadTypeName(roadType)}
                    </Badge>
                  )}
                  <Badge
                    size="lg"
                    variant="light"
                    color="blue"
                    leftSection={<Icons.Map size={14} />}
                  >
                    {getBaseTaskType(recipe.taskType) === MODEL_TASK_TYPES.TRAIN_DETECTION &&
                    recipe.points &&
                    recipe.points.length > 0 &&
                    (!recipe.regions || recipe.regions.length === 0)
                      ? `1 ${t('recipes:details.roi')}`
                      : `${recipe.regions?.length || 0} ${t('recipes:details.regions')}`}
                  </Badge>
                  {recipe.connections && recipe.connections.length > 0 && (
                    <Badge
                      size="lg"
                      variant="light"
                      color="green"
                      leftSection={<Icons.Route size={14} />}
                    >
                      {recipe.connections.length} {t('recipes:details.connections')}
                    </Badge>
                  )}
                </Group>
              </Group>
            </Box>

            <Box
              p="xs"
              style={{
                alignItems: 'center',
                backgroundColor: isDark ? theme.colors.dark?.[7] || theme.colors.gray[8] : 'white',
                display: 'flex',
                flex: 1,
                justifyContent: 'center',
              }}
            >
              {recipe.extractedFrame ? (
                <RegionVisualization recipe={recipe!} theme={theme} />
              ) : (
                <Stack align="center" gap="md">
                  <Icons.Map size={72} style={{ color: theme.colors.gray[5], opacity: 0.2 }} />
                  <Text size="lg" fw={500} c="dimmed" ta="center">
                    No Visualization Available
                  </Text>
                  <Text size="sm" c="dimmed" ta="center" style={{ maxWidth: '400px' }}>
                    Upload a frame image to see the region visualization
                  </Text>
                </Stack>
              )}
            </Box>
          </Card>
        </Grid.Col>

        {/* Region Details */}
        <Grid.Col span={{ base: 12, lg: 4 }}>
          <Stack gap="md" h="580px">
            {/* Regions Section */}
            <Card
              p="lg"
              radius="md"
              withBorder
              style={{
                display: 'flex',
                flexDirection: 'column',
                height:
                  recipe.connections?.length && recipe.connections.length > 0 ? '50%' : '100%',
              }}
            >
              <Group justify="space-between" mb="md">
                <Title order={5}>{t('recipes:details.definedRegions')}</Title>
                <Badge size="sm" variant="light" color="blue">
                  {getBaseTaskType(recipe.taskType) === MODEL_TASK_TYPES.TRAIN_DETECTION &&
                  recipe.points &&
                  recipe.points.length > 0 &&
                  (!recipe.regions || recipe.regions.length === 0)
                    ? `1 ${t('recipes:details.roi')}`
                    : `${recipe.regions?.length || 0} ${t('recipes:details.regions')}`}
                </Badge>
              </Group>

              <ScrollArea h="100%" offsetScrollbars scrollbarSize={6} style={{ flex: 1 }}>
                <Stack gap="xs" pr="xs">
                  {/* Show ROI for train detection if no regions defined */}
                  {getBaseTaskType(recipe.taskType) === MODEL_TASK_TYPES.TRAIN_DETECTION &&
                    recipe.points &&
                    recipe.points.length > 0 &&
                    (!recipe.regions || recipe.regions.length === 0) &&
                    (() => {
                      const bbox = getBoundingBox(recipe.points);
                      return (
                        bbox && (
                          <Paper p="sm" radius="md" withBorder>
                            <Group gap="xs" wrap="nowrap">
                              <Box
                                style={{
                                  backgroundColor: theme.colors.orange[5],
                                  borderRadius: '4px',
                                  flexShrink: 0,
                                  height: 28,
                                  width: 4,
                                }}
                              />
                              <div style={{ flex: 1, minWidth: 0 }}>
                                <Group gap="xs" wrap="nowrap">
                                  <Text fw={500} size="sm">
                                    {t('recipes:details.regionOfInterest')}
                                  </Text>
                                </Group>
                                <Group gap="xs" mt={4}>
                                  <Text size="xs" c="dimmed">
                                    {t('recipes:region.detectionArea')}
                                  </Text>
                                  <Text size="xs" c="dimmed">
                                    •
                                  </Text>
                                  <Text size="xs" c="dimmed">
                                    {recipe.points.length} {t('recipes:region.points')}
                                  </Text>
                                  <Text size="xs" c="dimmed">
                                    •
                                  </Text>
                                  <Text size="xs" c="dimmed">
                                    ({bbox.x1}, {bbox.y1}) to ({bbox.x2}, {bbox.y2})
                                  </Text>
                                </Group>
                              </div>
                            </Group>
                          </Paper>
                        )
                      );
                    })()}
                  {recipe.regions &&
                    recipe.regions.length > 0 &&
                    recipe.regions.map((region, index) => (
                      <Paper key={region.id} p="sm" radius="md" withBorder>
                        <Group gap="xs" wrap="nowrap">
                          <Box
                            style={{
                              backgroundColor: region.color || getRegionColor(theme, index),
                              borderRadius: '4px',
                              flexShrink: 0,
                              height: 28,
                              width: 4,
                            }}
                          />
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <Group gap="xs" wrap="nowrap">
                              <Tooltip label={region.name} disabled={region.name.length <= 20}>
                                <Text
                                  fw={500}
                                  size="sm"
                                  style={{
                                    maxWidth: '100%',
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                    whiteSpace: 'nowrap',
                                  }}
                                >
                                  {region.name}
                                </Text>
                              </Tooltip>
                            </Group>
                            <Group gap="xs" mt={4}>
                              <Text size="xs" c="dimmed">
                                {region.points.length} {t('recipes:region.points')}
                              </Text>
                            </Group>
                          </div>
                        </Group>
                      </Paper>
                    ))}
                </Stack>
              </ScrollArea>
            </Card>

            {/* Connections Section */}
            {recipe.connections && recipe.connections.length > 0 && (
              <Card
                p="lg"
                radius="md"
                withBorder
                style={{ display: 'flex', flexDirection: 'column', height: 'calc(50% - 8px)' }}
              >
                <Group justify="space-between" mb="md">
                  <Title order={5}>{t('recipes:details.connections')}</Title>
                  <Badge size="sm" variant="light" color="blue">
                    {recipe.connections.length} {t('recipes:details.routes')}
                  </Badge>
                </Group>

                <ScrollArea h="100%" offsetScrollbars scrollbarSize={6} style={{ flex: 1 }}>
                  <Stack gap={6} pr="xs">
                    {recipe.connections.map((conn) => {
                      const sourceRegion = recipe.regions?.find((r) => r.id === conn.sourceId);
                      const destRegion = recipe.regions?.find((r) => r.id === conn.destinationId);
                      return (
                        <Paper
                          key={conn.id}
                          p="xs"
                          radius="sm"
                          withBorder
                          style={{
                            backgroundColor: isDark
                              ? theme.colors.dark?.[7] || theme.colors.gray[8]
                              : theme.white,
                            borderColor: isDark
                              ? theme.colors.dark?.[4] || theme.colors.gray[6]
                              : theme.colors.gray[2],
                          }}
                        >
                          <Group gap="xs" wrap="nowrap" style={{ width: '100%' }}>
                            <Box
                              style={{
                                backgroundColor:
                                  (sourceRegion as (typeof recipe.regions)[0] & { color?: string })
                                    ?.color || theme.colors.gray[6],
                                borderRadius: '3px',
                                flexShrink: 0,
                                height: 20,
                                width: 3,
                              }}
                            />
                            <Tooltip
                              label={sourceRegion?.name}
                              disabled={!sourceRegion?.name || sourceRegion.name.length <= 15}
                            >
                              <Text
                                size="xs"
                                fw={500}
                                style={{
                                  flex: 1,
                                  minWidth: 0,
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                  whiteSpace: 'nowrap',
                                }}
                              >
                                {sourceRegion?.name}
                              </Text>
                            </Tooltip>
                            <Icons.ArrowRight
                              size={14}
                              color={theme.colors.gray[5]}
                              style={{ flexShrink: 0 }}
                            />
                            <Box
                              style={{
                                backgroundColor:
                                  (destRegion as (typeof recipe.regions)[0] & { color?: string })
                                    ?.color || theme.colors.gray[6],
                                borderRadius: '3px',
                                flexShrink: 0,
                                height: 20,
                                width: 3,
                              }}
                            />
                            <Tooltip
                              label={destRegion?.name}
                              disabled={!destRegion?.name || destRegion.name.length <= 15}
                            >
                              <Text
                                size="xs"
                                fw={500}
                                style={{
                                  flex: 1,
                                  minWidth: 0,
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                  whiteSpace: 'nowrap',
                                }}
                              >
                                {destRegion?.name}
                              </Text>
                            </Tooltip>
                          </Group>
                        </Paper>
                      );
                    })}
                  </Stack>
                </ScrollArea>
              </Card>
            )}
          </Stack>
        </Grid.Col>
      </Grid>
    );
  };

  const renderModelConfigTab = () => {
    if (!recipe) return null;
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
                  </div>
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
                      {getTaskTypeLabel(recipe.taskType, t)}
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
                            {(() => {
                              const method = recipe.params.determination_method;
                              if (method === 'center') return t('recipes:region.detectionPointCenter');
                              if (method === 'bottom_center') return t('recipes:region.detectionPointBottomCenter');
                              if (method === 'any_corner_point') return t('recipes:region.detectionPointAnyCorner');
                              return method;
                            })()}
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
          <Grid.Col span={{ base: 12, lg: 7 }}>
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
                                {/* Display vehicle category if it exists */}
                                {label.vehicleCategory && (
                                  <Badge
                                    size="sm"
                                    variant="light"
                                    color={label.vehicleCategory === 'special' ? 'blue' : 'orange'}
                                  >
                                    {label.vehicleCategory === 'special'
                                      ? t('models:recipeCreation.specialVehicle')
                                      : t('models:recipeCreation.constructionVehicle')}
                                  </Badge>
                                )}
                                {/* Also check for categorize field from API */}
                                {!label.vehicleCategory && label.categorize && (
                                  <Badge
                                    size="sm"
                                    variant="light"
                                    color={
                                      label.categorize === 'special_vehicle' ? 'blue' : 'orange'
                                    }
                                  >
                                    {label.categorize === 'special_vehicle'
                                      ? t('models:recipeCreation.specialVehicle')
                                      : t('models:recipeCreation.constructionVehicle')}
                                  </Badge>
                                )}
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
                                    {t('models:labelEditor.minWidth')}: {label.widthThreshold ?? 0}
                                    px
                                  </Text>
                                </Group>
                                <Group gap="xs">
                                  <Icons.Dimensions size={14} style={{ opacity: 0.6 }} />
                                  <Text size="sm" c="dimmed">
                                    {t('models:labelEditor.minHeight')}:{' '}
                                    {label.heightThreshold ?? 0}px
                                  </Text>
                                </Group>
                                <Group gap="xs">
                                  <Icons.Dimensions size={14} style={{ opacity: 0.6 }} />
                                  <Text size="sm" c="dimmed">
                                    {t('models:labelEditor.minArea')}:{' '}
                                    {label.areaThreshold ??
                                      (label.widthThreshold ?? 0) * (label.heightThreshold ?? 0)}
                                    px²
                                  </Text>
                                </Group>
                              </Group>
                            </div>
                          </Group>
                        </Paper>
                      ))}
                    </Stack>
                  </ScrollArea>
                ) : (
                  <Center style={{ flex: 1, minHeight: 200 }}>
                    <Stack align="center" gap="md">
                      <Icons.InfoCircle size={48} style={{ opacity: 0.3 }} />
                      <Text c="dimmed">No detection labels configured</Text>
                    </Stack>
                  </Center>
                )}
              </Stack>
            </Card>
          </Grid.Col>
        </Grid>
      </Stack>
    );
  };

  const renderContent = () => {
    if (!recipe) return null;

    const taskTypeIcon =
      getBaseTaskType(recipe.taskType) === MODEL_TASK_TYPES.TRAFFIC_STATISTICS
        ? Icons.ChartBar
        : Icons.Train;
    const TaskTypeIcon = taskTypeIcon;

    return (
      <Stack gap="xl">
        {/* Header Card */}
        <Card p="xl" radius="md" withBorder>
          <Stack gap="md">
            {/* First Row: Navigation, Title, Description, and Actions */}
            <Group justify="space-between" align="flex-start">
              <Group gap="md" align="flex-start">
                <ActionIcon variant="subtle" size="lg" onClick={handleBack}>
                  <Icons.ArrowLeft size={20} />
                </ActionIcon>
                <div>
                  <Title order={2}>{recipe.name}</Title>
                  {recipe.description && (
                    <Text size="sm" c="dimmed" mt="xs" style={{ maxWidth: '600px' }}>
                      {recipe.description} asd
                    </Text>
                  )}
                </div>
              </Group>

              <Group gap="sm">
                <Can
                  perform="export"
                  on="recipes"
                  yes={
                    <Button
                      leftSection={<Icons.Download size={16} />}
                      variant="light"
                      onClick={handleExportRecipe}
                      loading={exportRecipe.isPending}
                    >
                      {t('recipes:actions.export')}
                    </Button>
                  }
                />
                {/* <Can
                  perform="create"
                  on="tasks"
                  yes={
                    <Button leftSection={<Icons.Plus size={16} />} onClick={handleCreateTask}>
                      {t('recipes:actions.createTask')}
                    </Button>
                  }
                /> */}
                <Can
                  perform="update"
                  on="recipes"
                  yes={
                    <Button
                      leftSection={<Icons.Edit size={16} />}
                      variant="light"
                      onClick={handleEdit}
                    >
                      {t('common:action.edit')}
                    </Button>
                  }
                />
                <Can
                  perform="delete"
                  on="recipes"
                  yes={
                    <ActionIcon variant="light" color="red" size="lg" onClick={handleDelete}>
                      <Icons.Trash size={18} />
                    </ActionIcon>
                  }
                />
              </Group>
            </Group>

            {/* Second Row: Metadata */}
            <Group gap="md" wrap="nowrap" style={{ overflowX: 'auto' }}>
              <Group gap="xs">
                <TaskTypeIcon size={16} style={{ opacity: 0.6 }} />
                <Text size="sm" c="dimmed">
                  {t('recipes:labels.taskType')}:
                </Text>
                <Badge color={getTaskTypeColor(recipe.taskType)} variant="light">
                  {getTaskTypeLabel(recipe.taskType, t)}
                </Badge>
              </Group>

              <Group gap="xs">
                <Icons.Calendar size={16} style={{ opacity: 0.6 }} />
                <Text size="sm" c="dimmed">
                  {t('recipes:labels.created')}:
                </Text>
                <Tooltip
                  label={formatDateTime(
                    recipe.createdAt,
                    i18n.language === 'zh-TW' ? 'zh-TW' : 'en-US'
                  )}
                >
                  <Text size="sm" fw={500}>
                    {formatRelativeTime(
                      recipe.createdAt,
                      i18n.language === 'zh-TW' ? 'zh-TW' : 'en-US'
                    )}
                  </Text>
                </Tooltip>
              </Group>

              <Group gap="xs">
                <Icons.Clock size={16} style={{ opacity: 0.6 }} />
                <Text size="sm" c="dimmed">
                  {t('recipes:labels.lastModified')}:
                </Text>
                {recipe.updatedAt ? (
                  <Tooltip
                    label={formatDateTime(
                      recipe.updatedAt,
                      i18n.language === 'zh-TW' ? 'zh-TW' : 'en-US'
                    )}
                  >
                    <Text size="sm" fw={500}>
                      {formatRelativeTime(
                        recipe.updatedAt,
                        i18n.language === 'zh-TW' ? 'zh-TW' : 'en-US'
                      )}
                    </Text>
                  </Tooltip>
                ) : (
                  <Text size="sm" fw={500}>
                    N/A
                  </Text>
                )}
              </Group>

              {recipe.createdBy && (
                <Group gap="xs">
                  <Icons.User size={16} style={{ opacity: 0.6 }} />
                  <Text size="sm" c="dimmed">
                    {t('recipes:labels.creator')}:
                  </Text>
                  <Text size="sm" fw={500}>
                    {recipe.createdBy.username}
                  </Text>
                </Group>
              )}
            </Group>
          </Stack>
        </Card>

        {/* Tabs for different sections */}
        <Tabs value={activeTab} onChange={setActiveTab}>
          <Tabs.List>
            <Tabs.Tab value="regions" leftSection={<Icons.Map size={16} />}>
              {t('recipes:tabs.regions')}
            </Tabs.Tab>
            <Tabs.Tab value="model" leftSection={<Icons.Brain size={16} />}>
              {t('recipes:tabs.modelConfig')}
            </Tabs.Tab>
          </Tabs.List>

          <Tabs.Panel value="regions" pt="xl">
            {renderRegionsTab()}
          </Tabs.Panel>

          <Tabs.Panel value="model" pt="xl">
            {renderModelConfigTab()}
          </Tabs.Panel>
        </Tabs>
      </Stack>
    );
  };

  if (isLoading || isDeleting) {
    return (
      <Center h="50vh">
        <Loader size="lg" />
      </Center>
    );
  }

  if ((error || !recipe) && !isDeleting) {
    return (
      <Container size="sm" mt="xl">
        <Center>
          <Stack align="center" gap="md">
            <Icons.AlertCircle size={48} style={{ opacity: 0.5 }} />
            <Title order={3} c="dimmed">
              {t('recipes:errors.recipeNotFound')}
            </Title>
            <Button onClick={handleBack} leftSection={<Icons.ArrowLeft size={16} />}>
              {t('common:action.goBack')}
            </Button>
          </Stack>
        </Center>
      </Container>
    );
  }

  return (
    <>
      <Container size="xl" py="xl">
        {renderContent()}
      </Container>

      {/* Delete Confirmation Dialog */}
      <ConfirmationDialog
        opened={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        onConfirm={confirmDeleteRecipe}
        title={t('recipes:modals.deleteRecipe.title')}
        message={t('recipes:modals.deleteRecipe.message', { name: recipe?.name ?? '' })}
        confirmText={t('recipes:modals.deleteRecipe.confirm')}
        cancelText={t('common:button.cancel')}
        confirmColor="red"
        loading={deleteRecipeMutation.isPending}
      />
    </>
  );
}
