import {
  Badge,
  Box,
  Card,
  Grid,
  Group,
  Paper,
  ScrollArea,
  Stack,
  Text,
  Title,
  Tooltip,
  useComputedColorScheme,
  useMantineTheme,
} from '@mantine/core';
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

import { Icons } from '@/components/icons';
import { useAuthenticatedImage } from '@/hooks/use-authenticated-image';
import { getBaseTaskType, MODEL_TASK_TYPES } from '@/lib/constants/task-types';
import { getRegionColor } from '@/lib/theme-utils';
import type { Point, Region } from '@/lib/validator/recipe';
import type { Recipe } from '@/types/recipe';

interface TaskRecipeRegionsTabProps {
  recipe: Recipe;
}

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
function RegionVisualization({
  recipe,
  theme,
}: {
  recipe: Recipe;
  theme: ReturnType<typeof useMantineTheme>;
}) {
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
          {recipe.regions &&
            recipe.regions.length > 0 &&
            // Draw regions as polygons
            recipe.regions.map((region) => {
              const points = region.points.flatMap((p) => [p.x * coordScaleX, p.y * coordScaleY]);
              const isTrainDetection =
                getBaseTaskType(recipe.taskType) === MODEL_TASK_TYPES.TRAIN_DETECTION;
              const regionColor =
                region.color ?? (isTrainDetection ? theme.colors.orange[5] : theme.colors.blue[5]);

              return (
                <React.Fragment key={region.id}>
                  <Line
                    points={points}
                    closed
                    fill={`${regionColor}20`}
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
                    (() => {
                      const scaledPoints = region.points.map(p => ({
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
            })}

          {/* Draw connections between regions */}
          {recipe.connections &&
            recipe.connections.length > 0 &&
            recipe.connections.map((connection) => {
              const fromRegion = recipe.regions?.find((r) => r.id === connection.sourceId);
              const toRegion = recipe.regions?.find((r) => r.id === connection.destinationId);

              if (!fromRegion || !toRegion) return null;

              const fromCenter = getRegionCenter(fromRegion);
              const toCenter = getRegionCenter(toRegion);

              if (!fromCenter || !toCenter) return null;

              return (
                <Arrow
                  key={connection.id}
                  points={[
                    fromCenter.x * coordScaleX,
                    fromCenter.y * coordScaleY,
                    toCenter.x * coordScaleX,
                    toCenter.y * coordScaleY,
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

export function TaskRecipeRegionsTab({ recipe }: TaskRecipeRegionsTabProps) {
  const { t } = useTranslation(['recipes']);
  const theme = useMantineTheme();
  const computedColorScheme = useComputedColorScheme();
  const isDark = computedColorScheme === 'dark';

  // Get the road type name for display - matches recipe details logic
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

  // Get the road type from the recipe level - matches recipe details logic
  const roadType =
    'roadType' in recipe && typeof recipe === 'object'
      ? ((recipe as unknown as Record<string, unknown>).roadType as string | undefined)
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
            p="xs"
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
            p="xl"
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

      {/* Region List */}
      <Grid.Col span={{ base: 12, lg: 4 }}>
        <Stack gap="md" h="580px">
          <Card
            p="lg"
            radius="md"
            withBorder
            style={{
              display: 'flex',
              flex: 1,
              flexDirection: 'column',
              height: recipe.connections?.length && recipe.connections.length > 0 ? '50%' : '100%',
            }}
          >
            <Group justify="space-between" mb="md">
              <Title order={5}>{t('recipes:details.definedRegions')}</Title>
              <Badge size="sm" variant="light" color="blue">
                {`${recipe.regions?.length || 0} ${t('recipes:details.regions')}`}
              </Badge>
            </Group>

            {recipe.regions && recipe.regions.length > 0 ? (
              <ScrollArea h="100%" offsetScrollbars scrollbarSize={6} style={{ flex: 1 }}>
                <Stack gap="xs" pr="xs">
                  {recipe.regions.map((region, index) => (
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
                            <Text fw={500} size="sm">
                              {region.name}
                            </Text>
                          </Group>
                          <Group gap="xs" mt={4}>
                            <Text size="xs" c="dimmed">
                              {region.points?.length || 0} {t('recipes:region.points')}
                            </Text>
                          </Group>
                        </div>
                      </Group>
                    </Paper>
                  ))}
                </Stack>
              </ScrollArea>
            ) : (
              <Stack align="center" justify="center" h="100%">
                <Icons.Map size={48} style={{ opacity: 0.3 }} />
                <Text size="sm" c="dimmed" ta="center">
                  {t('recipes:details.noRegionsConfigured')}
                </Text>
              </Stack>
            )}
          </Card>

          {/* Connections */}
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
                              backgroundColor: sourceRegion?.color || theme.colors.gray[6],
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
                              backgroundColor: destRegion?.color || theme.colors.gray[6],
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
}
