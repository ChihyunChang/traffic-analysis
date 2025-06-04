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
  rem,
  ScrollArea,
  Stack,
  Tabs,
  Text,
  Title,
  Tooltip,
  useComputedColorScheme,
  useMantineTheme,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import React, { useEffect,useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate,useParams } from "react-router-dom";
import { Stage, Layer, Line, Image as KonvaImage, Arrow, Circle, Text as KonvaText } from "react-konva";
import useImage from "use-image";

import { Icons } from "@/components/icons";
import { confirmDelete } from "@/lib/confirmation";
import { useExportRecipe, MOCK_RECIPES } from "@/lib/queries/recipe";
import { useRecipeStore } from "@/lib/store/recipe-store";
import { getRegionColor } from "@/lib/theme-utils";
import { formatDateSimple,getTaskTypeColor } from "@/lib/utils";

// Canvas visualization component
function RegionVisualization({ recipe, theme }: { recipe: any; theme: any }) {
  const [image] = useImage(recipe.frameImageUrl || '');
  const [hoveredRegion, setHoveredRegion] = useState<string | null>(null);
  
  // Canvas dimensions - exact frame size
  const CANVAS_WIDTH = 600;
  const CANVAS_HEIGHT = 400;
  
  // Original dimensions when regions were drawn
  // Use frameWidth/frameHeight if available, otherwise assume 600x400
  const ORIGINAL_WIDTH = recipe.frameWidth || 600;
  const ORIGINAL_HEIGHT = recipe.frameHeight || 400;
  
  // Calculate scale factors for coordinates
  const coordScaleX = CANVAS_WIDTH / ORIGINAL_WIDTH;
  const coordScaleY = CANVAS_HEIGHT / ORIGINAL_HEIGHT;
  
  // Get center point of a region
  const getRegionCenter = (region: any) => {
    if (!region.points || region.points.length === 0) return null;
    const sumX = region.points.reduce((sum: number, p: any) => sum + p.x, 0);
    const sumY = region.points.reduce((sum: number, p: any) => sum + p.y, 0);
    return {
      x: sumX / region.points.length,
      y: sumY / region.points.length
    };
  };
  
  return (
    <Box>
      <Stage width={CANVAS_WIDTH} height={CANVAS_HEIGHT} style={{ 
        borderRadius: '8px',
        overflow: 'hidden',
        boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)'
      }}>
      <Layer>
        {/* Background image - stretch to fill canvas */}
        {image && (
          <KonvaImage
            image={image}
            x={0}
            y={0}
            width={CANVAS_WIDTH}
            height={CANVAS_HEIGHT}
          />
        )}
        
        {/* Draw regions using coordinate scaling */}
        {recipe.regions.map((region: any) => {
          const points = region.points.flatMap((p: any) => [
            p.x * coordScaleX,
            p.y * coordScaleY
          ]);
          
          return (
            <Line
              key={region.id}
              points={points}
              closed
              fill={region.color ? region.color + '20' : theme.colors.blue[5] + '20'}
              stroke={region.color || theme.colors.blue[5]}
              strokeWidth={hoveredRegion === region.id ? 4 : 2.5}
              opacity={hoveredRegion && hoveredRegion !== region.id ? 0.5 : 1}
              onMouseEnter={() => setHoveredRegion(region.id)}
              onMouseLeave={() => setHoveredRegion(null)}
              shadowBlur={hoveredRegion === region.id ? 8 : 0}
              shadowColor={region.color || theme.colors.blue[5]}
              shadowOpacity={0.3}
            />
          );
        })}
        
        {/* Draw connections */}
        {recipe.connections?.map((conn: any) => {
          const sourceRegion = recipe.regions.find((r: any) => r.id === conn.sourceId);
          const destRegion = recipe.regions.find((r: any) => r.id === conn.destinationId);
          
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
                destCenter.y * coordScaleY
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
        
        {/* Draw region centers */}
        {recipe.regions.map((region: any) => {
          const center = getRegionCenter(region);
          if (!center) return null;
          
          return (
            <Circle
              key={`center-${region.id}`}
              x={center.x * coordScaleX}
              y={center.y * coordScaleY}
              radius={4}
              fill="white"
              stroke={region.color || theme.colors.blue[5]}
              strokeWidth={2}
              shadowBlur={4}
              shadowColor={region.color || theme.colors.blue[5]}
              shadowOpacity={0.5}
            />
          );
        })}
      </Layer>
    </Stage>
    </Box>
  );
}

export function RecipeDetailsPage() {
  const { t } = useTranslation(["recipes", "common"]);
  const { recipeId } = useParams<{ recipeId: string }>();
  const navigate = useNavigate();
  const theme = useMantineTheme();
  const computedColorScheme = useComputedColorScheme();
  const isDark = computedColorScheme === 'dark';
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<string | null>("regions");
  
  // Export recipe hook
  const exportRecipe = useExportRecipe();

  // Get recipe from store or mock data
  const { recipes } = useRecipeStore();
  
  // Find recipe in store or use mock data
  const recipeFromStore = recipes.find(r => r.id === recipeId);
  const mockRecipe = MOCK_RECIPES.find(r => r.id === recipeId) || MOCK_RECIPES[0];
  const recipe = recipeFromStore || mockRecipe;


  // Simulate loading
  useEffect(() => {
    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 500);
    return () => clearTimeout(timer);
  }, []);

  const handleBack = () => {
    navigate("/recipes");
  };

  const handleEdit = () => {
    navigate(`/recipes/${recipeId}/edit`);
  };

  const handleDelete = () => {
    confirmDelete(recipe.name, t("recipes:common.recipe"), () => {
      notifications.show({
        color: "green",
        message: t("recipes:notifications.deleteSuccessMessage"),
        title: t("recipes:notifications.deleteSuccess"),
      });
      navigate("/recipes");
    });
  };

  const handleCreateTask = () => {
    navigate("/tasks/create", { state: { recipeId: recipe.id } });
  };

  const handleExportRecipe = () => {
    if (recipeId) {
      exportRecipe.mutate(recipeId);
    }
  };



  const renderRegionsTab = () => {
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
        case "straight":
          return t("recipes:labels.straight");
        case "tJunction":
          return t("recipes:labels.tJunction");
        case "crossroads":
          return t("recipes:labels.crossroads");
        default:
          return t("recipes:labels.unknown");
      }
    };

    // Get the road type from the first region (assuming all regions have the same road type)
    const roadType = recipe.regions.length > 0 && 'roadType' in recipe.regions[0] 
      ? (recipe.regions[0] as (typeof recipe.regions)[0] & { roadType?: string }).roadType 
      : undefined;

    return (
      <Grid gutter="lg">
        {/* Region Visualization */}
        <Grid.Col span={{ base: 12, lg: 8 }}>
          <Card p={0} radius="lg" withBorder style={{ overflow: 'hidden', height: '552px', display: 'flex', flexDirection: 'column' }}>
            <Box p="lg" style={{ 
              backgroundColor: isDark ? theme.colors.dark?.[8] || theme.colors.gray[9] : theme.colors.gray[0],
              borderBottom: `1px solid ${isDark ? theme.colors.dark?.[5] || theme.colors.gray[7] : theme.colors.gray[2]}`
            }}>
              <Group justify="space-between">
                <div>
                  <Title order={4}>{t("recipes:labels.regionConfiguration")}</Title>
                  {roadType && (
                    <Text size="sm" c="dimmed" mt={4}>
                      {getRoadTypeName(roadType)}
                    </Text>
                  )}
                </div>
                <Group gap="xs">
                  <Badge size="lg" variant="light" color="blue" leftSection={<Icons.Map size={14} />}>
                    {recipe.regions.length} {t("recipes:details.regions")}
                  </Badge>
                  {recipe.connections?.length > 0 && (
                    <Badge size="lg" variant="light" color="green" leftSection={<Icons.Route size={14} />}>
                      {recipe.connections.length} {t("recipes:details.connections")}
                    </Badge>
                  )}
                </Group>
              </Group>
            </Box>
            
            <Box p="xl" style={{ backgroundColor: isDark ? theme.colors.dark?.[7] || theme.colors.gray[8] : 'white', flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              {'frameImageUrl' in recipe && recipe.frameImageUrl ? (
                <RegionVisualization recipe={recipe} theme={theme} />
              ) : (
                <Stack align="center" gap="md">
                  <Icons.Map size={72} style={{ opacity: 0.2, color: theme.colors.gray[5] }} />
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
          <Stack gap="md" h="552px">
            {/* Regions Section */}
            <Card p="lg" radius="md" withBorder style={{ height: recipe.connections && recipe.connections.length > 0 ? '50%' : '100%', display: 'flex', flexDirection: 'column' }}>
              <Group justify="space-between" mb="md">
                <Title order={5}>{t("recipes:details.definedRegions")}</Title>
                <Badge size="sm" variant="light" color="blue">
                  {recipe.regions.length} {t("recipes:details.regions")}
                </Badge>
              </Group>
              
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
                            <Tooltip label={region.name} disabled={region.name.length <= 20}>
                              <Text 
                                fw={500} 
                                size="sm"
                                style={{ 
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                  whiteSpace: 'nowrap',
                                  maxWidth: '100%'
                                }}
                              >
                                {region.name}
                              </Text>
                            </Tooltip>
                          </Group>
                          <Group gap="xs" mt={4}>
                            <Text size="xs" c="dimmed">
                              {region.points.length} points
                            </Text>
                            <Text size="xs" c="dimmed">•</Text>
                            <Text size="xs" c="dimmed">
                              {region.type === "areaOfInterest" ? "Detection area" : region.type}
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
              <Card p="lg" radius="md" withBorder style={{ height: 'calc(50% - 8px)', display: 'flex', flexDirection: 'column' }}>
                <Group justify="space-between" mb="md">
                  <Title order={5}>{t("recipes:details.connections")}</Title>
                  <Badge size="sm" variant="light" color="blue">
                    {recipe.connections.length} {t("recipes:details.routes")}
                  </Badge>
                </Group>
                
                <ScrollArea h="100%" offsetScrollbars scrollbarSize={6} style={{ flex: 1 }}>
                  <Stack gap={6} pr="xs">
                    {recipe.connections.map((conn) => {
                      const sourceRegion = recipe.regions.find(r => r.id === conn.sourceId);
                      const destRegion = recipe.regions.find(r => r.id === conn.destinationId);
                      return (
                        <Paper
                          key={conn.id}
                          p="xs"
                          radius="sm"
                          withBorder
                          style={{
                            backgroundColor: isDark ? theme.colors.dark?.[7] || theme.colors.gray[8] : theme.white,
                            borderColor: isDark ? theme.colors.dark?.[4] || theme.colors.gray[6] : theme.colors.gray[2],
                          }}
                        >
                          <Group gap="xs" wrap="nowrap" style={{ width: '100%' }}>
                            <Box
                              style={{
                                backgroundColor: (sourceRegion as typeof recipe.regions[0] & { color?: string })?.color || theme.colors.gray[6],
                                borderRadius: '3px',
                                height: 20,
                                width: 3,
                                flexShrink: 0
                              }}
                            />
                            <Tooltip label={sourceRegion?.name} disabled={!sourceRegion?.name || sourceRegion.name.length <= 15}>
                              <Text 
                                size="xs" 
                                fw={500}
                                style={{
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                  whiteSpace: 'nowrap',
                                  flex: 1,
                                  minWidth: 0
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
                                backgroundColor: (destRegion as typeof recipe.regions[0] & { color?: string })?.color || theme.colors.gray[6],
                                borderRadius: '3px',
                                height: 20,
                                width: 3,
                                flexShrink: 0
                              }}
                            />
                            <Tooltip label={destRegion?.name} disabled={!destRegion?.name || destRegion.name.length <= 15}>
                              <Text 
                                size="xs" 
                                fw={500}
                                style={{
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                  whiteSpace: 'nowrap',
                                  flex: 1,
                                  minWidth: 0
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
    return (
      <Stack gap="lg">

        <Grid gutter="lg">
          {/* Model Information */}
          <Grid.Col span={{ base: 12, lg: 5 }}>
            <Card withBorder p="lg" h="100%">
              <Stack gap="md">
                <Group gap="sm">
                  <Icons.Brain size={24} />
                  <div style={{ flex: 1 }}>
                    <Text fw={500} size="lg">{recipe.modelConfig?.name || recipe.modelName || "Traffic Vehicle Detector"}</Text>
                    <Text size="sm" c="dimmed">{recipe.taskType === "trafficStatistics" ? "Traffic Analysis Model" : "Detection Model"}</Text>
                  </div>
                  <Badge size="sm" color="green" variant="dot">
                    {t("recipes:modelConfig.active")}
                  </Badge>
                </Group>
                
                <Divider />
                
                <Stack gap="xs">
                  <div>
                    <Text size="sm" c="dimmed">{t("recipes:labels.taskType")}</Text>
                    <Badge color={getTaskTypeColor(recipe.taskType)} variant="light" size="lg" mt={4}>
                      {t(`recipes:taskTypes.${recipe.taskType}`)}
                    </Badge>
                  </div>
                  
                  {recipe.modelConfig?.labels && recipe.modelConfig.labels.length > 0 && (
                    <div>
                      <Text size="sm" c="dimmed">{t("recipes:modelConfig.detectionLabels")}</Text>
                      <Group gap="xs" mt={4}>
                        {recipe.modelConfig.labels.map((label: any) => (
                          <Badge 
                            key={label.name || label.label} 
                            leftSection={
                              <Box 
                                style={{ 
                                  width: 8, 
                                  height: 8, 
                                  borderRadius: '50%', 
                                  backgroundColor: label.color 
                                }} 
                              />
                            }
                          >
                            {label.name || label.label}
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
            <Card withBorder p="lg" h="100%">
              <Stack gap="md">
                <div>
                  <Text fw={600} size="lg">{t("recipes:modelConfig.detectionConfiguration")}</Text>
                  <Text size="sm" c="dimmed">
                    {recipe.taskType === "trafficStatistics" ? "Vehicle detection parameters" : "Object detection settings"}
                  </Text>
                </div>

                <Divider />

                {recipe.modelConfig?.labels && recipe.modelConfig.labels.length > 0 ? (
                  <Stack gap="md">
                    {recipe.modelConfig.labels.map((label: any, index: number) => (
                      <Paper key={label.id || `label-${index}`} p="md" radius="md" withBorder>
                        <Group gap="md" wrap="nowrap">
                          <Box
                            style={{
                              backgroundColor: label.color,
                              borderRadius: theme.radius.sm,
                              flexShrink: 0,
                              height: 40,
                              width: 40,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center'
                            }}
                          >
                            <Icons.Car size={20} color="white" />
                          </Box>
                          
                          <div style={{ flex: 1 }}>
                            <Text fw={500} size="md">{label.name || label.label}</Text>
                            <Group gap="lg" mt="xs">
                              <Group gap="xs">
                                <Icons.Target size={14} style={{ opacity: 0.6 }} />
                                <Text size="sm" c="dimmed">
                                  Confidence: {((label.confidence || 0.75) * 100).toFixed(0)}%
                                </Text>
                              </Group>
                              <Group gap="xs">
                                <Icons.Dimensions size={14} style={{ opacity: 0.6 }} />
                                <Text size="sm" c="dimmed">
                                  Min size: {label.width_threshold || label.widthThreshold || 32}×{label.height_threshold || label.heightThreshold || 32}px
                                </Text>
                              </Group>
                            </Group>
                          </div>
                        </Group>
                      </Paper>
                    ))}
                  </Stack>
                ) : (
                  <Center style={{ height: 200 }}>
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

        {/* Processing Settings */}
        <Card withBorder p="lg">
          <Group justify="space-between" mb="md">
            <Text fw={600} size="lg">{t("recipes:modelConfig.processingSettings")}</Text>
            <Badge color="blue" variant="light" leftSection={<Icons.Settings size={14} />}>
              {recipe.taskType === "trafficStatistics" ? "Traffic Analysis" : "Object Detection"}
            </Badge>
          </Group>
          
          <Grid gutter="xl">
            <Grid.Col span={{ base: 12, sm: 6, lg: 4 }}>
              <Group gap="xs">
                <Icons.Percentage size={16} style={{ opacity: 0.6 }} />
                <Text size="sm" c="dimmed">{t("recipes:modelConfig.confidenceThreshold")}</Text>
              </Group>
              <Text fw={500} size="xl" mt={4}>{((recipe.confidenceThreshold || 0.75) * 100).toFixed(0)}%</Text>
            </Grid.Col>
            
            <Grid.Col span={{ base: 12, sm: 6, lg: 4 }}>
              <Group gap="xs">
                <Icons.Video size={16} style={{ opacity: 0.6 }} />
                <Text size="sm" c="dimmed">{t("recipes:modelConfig.inferenceStep")}</Text>
              </Group>
              <Text fw={500} size="xl" mt={4}>Every {recipe.inferenceStep || 5} frames</Text>
            </Grid.Col>
            
            {recipe.taskType === "trafficStatistics" && (
              <Grid.Col span={{ base: 12, sm: 6, lg: 4 }}>
                <Group gap="xs">
                  <Icons.Route size={16} style={{ opacity: 0.6 }} />
                  <Text size="sm" c="dimmed">{t("recipes:modelConfig.tracking")}</Text>
                </Group>
                <Badge 
                  color={recipe.enableTracking !== false ? "green" : "gray"} 
                  variant="filled" 
                  size="lg"
                  mt={4}
                >
                  {recipe.enableTracking !== false ? "Enabled" : "Disabled"}
                </Badge>
              </Grid.Col>
            )}
          </Grid>
        </Card>
      </Stack>
    );
  };


  const renderContent = () => {
    const taskTypeIcon = recipe.taskType === "trafficStatistics" ? Icons.ChartBar : Icons.Train;
    const TaskTypeIcon = taskTypeIcon;

    return (
      <Stack gap="xl">
        {/* Header Card */}
        <Card p="xl" radius="md" withBorder>
          <Group justify="space-between" mb="lg">
            <Group gap="md">
              <ActionIcon
                variant="subtle"
                size="lg"
                onClick={handleBack}
              >
                <Icons.ArrowLeft size={20} />
              </ActionIcon>
              <div style={{ flex: 1, minWidth: 0 }}>
                <Title order={2}>{recipe.name}</Title>
                <Tooltip label={recipe.description} disabled={!recipe.description || recipe.description.length <= 100}>
                  <Text 
                    size="sm" 
                    c="dimmed" 
                    mt={4}
                    style={{
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                      maxWidth: '600px'
                    }}
                  >
                    {recipe.description || ''}
                  </Text>
                </Tooltip>
              </div>
            </Group>
            
            <Group gap="sm">
              <Button
                leftSection={<Icons.Download size={16} />}
                variant="light"
                onClick={handleExportRecipe}
                loading={exportRecipe.isPending}
              >
                {t("recipes:actions.export")}
              </Button>
              <Button
                leftSection={<Icons.Plus size={16} />}
                onClick={handleCreateTask}
              >
                {t("recipes:actions.createTask")}
              </Button>
              <Button
                leftSection={<Icons.Edit size={16} />}
                variant="light"
                onClick={handleEdit}
              >
                {t("common:action.edit")}
              </Button>
              <ActionIcon
                variant="light"
                color="red"
                size="lg"
                onClick={handleDelete}
              >
                <Icons.Trash size={18} />
              </ActionIcon>
            </Group>
          </Group>
          
          <Group gap="xl" wrap="nowrap" style={{ overflowX: 'auto' }}>
            <Group gap="xs">
              <Icons.Tag size={16} style={{ opacity: 0.6 }} />
              <Text size="sm" c="dimmed">{t("recipes:labels.status")}:</Text>
              <Badge
                color={recipe.status === "active" ? "green" : recipe.status === "error" ? "red" : "gray"}
                variant="filled"
              >
                {t(`recipes:status.${recipe.status}`)}
              </Badge>
            </Group>
            
            <Group gap="xs">
              <TaskTypeIcon size={16} style={{ opacity: 0.6 }} />
              <Text size="sm" c="dimmed">{t("recipes:labels.taskType")}:</Text>
              <Badge
                color={getTaskTypeColor(recipe.taskType)}
                variant="light"
              >
                {t(`recipes:taskTypes.${recipe.taskType}`)}
              </Badge>
            </Group>
            
            <Group gap="xs">
              <Icons.Calendar size={16} style={{ opacity: 0.6 }} />
              <Text size="sm" c="dimmed">{t("recipes:labels.created")}:</Text>
              <Text size="sm" fw={500}>
                {formatDateSimple(recipe.createdAt)}
              </Text>
            </Group>
            
            <Group gap="xs">
              <Icons.Clock size={16} style={{ opacity: 0.6 }} />
              <Text size="sm" c="dimmed">{t("recipes:labels.lastModified")}:</Text>
              <Text size="sm" fw={500}>
                {recipe.updatedAt ? formatDateSimple(recipe.updatedAt) : t("common:labels.na")}
              </Text>
            </Group>
          </Group>
        </Card>

        {/* Tabs for different sections */}
        <Tabs value={activeTab} onChange={setActiveTab}>
          <Tabs.List>
            <Tabs.Tab value="regions" leftSection={<Icons.Map size={16} />}>
              {t("recipes:tabs.regions")}
            </Tabs.Tab>
            <Tabs.Tab value="model" leftSection={<Icons.Brain size={16} />}>
              {t("recipes:tabs.modelConfig")}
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

  if (isLoading) {
    return (
      <Center h="50vh">
        <Loader size="lg" />
      </Center>
    );
  }

  if (!recipe) {
    return (
      <Container size="sm" mt="xl">
        <Center>
          <Stack align="center" gap="md">
            <Icons.AlertCircle size={48} style={{ opacity: 0.5 }} />
            <Title order={3} c="dimmed">
              {t("recipes:errors.recipeNotFound")}
            </Title>
            <Button onClick={handleBack} leftSection={<Icons.ArrowLeft size={16} />}>
              {t("common:action.goBack")}
            </Button>
          </Stack>
        </Center>
      </Container>
    );
  }

  return <Container size="xl" py="xl">{renderContent()}</Container>;
}