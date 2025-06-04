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
import { useEffect,useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate,useParams } from "react-router-dom";

import { Icons } from "@/components/icons";
import { confirmDelete } from "@/lib/confirmation";
import { useExportRecipe, MOCK_RECIPES } from "@/lib/queries/recipe";
import { useRecipeStore } from "@/lib/store/recipe-store";
import { getRegionColor } from "@/lib/theme-utils";
import { formatDateSimple,getTaskTypeColor } from "@/lib/utils";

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
          <Card p="xl" radius="md" withBorder style={{ height: '500px' }}>
            <Stack h="100%">
              <Group justify="space-between">
                <Title order={4}>{t("recipes:labels.regionConfiguration")}</Title>
                <Badge variant="light" color="blue">
                  {recipe.regions.length} {t("recipes:details.regions")} • {recipe.connections?.length || 0} {t("recipes:details.connections")}{roadType ? ` • ${getRoadTypeName(roadType)}` : ''}
                </Badge>
              </Group>
              
              <Center style={{ flex: 1, flexDirection: "column" }}>
                <Icons.Map size={72} style={{ opacity: 0.3 }} />
                <Text size="xl" fw={600} c="dimmed" mt="lg" ta="center">
                  Region Visualization
                </Text>
                <Text size="md" c="dimmed" mt="sm" ta="center" style={{ maxWidth: '500px' }}>
                  Interactive region visualization with road type configuration will display here.
                </Text>
                <Badge
                  variant="light"
                  color="blue"
                  size="sm"
                  mt="md"
                >
                  Coming Soon
                </Badge>
              </Center>
            </Stack>
          </Card>
        </Grid.Col>
        
        {/* Region Details */}
        <Grid.Col span={{ base: 12, lg: 4 }}>
          <Stack gap="md" h={500} style={{ minHeight: 0 }}>
            {/* Regions Section - Now takes 50% height */}
            <Card p="lg" radius="md" withBorder style={{ display: 'flex', flex: 1, flexDirection: 'column', minHeight: 0 }}>
              <Group justify="space-between" mb="md">
                <Title order={5}>{t("recipes:details.definedRegions")}</Title>
                <Badge size="sm" variant="light" color="blue">
                  {recipe.regions.length} {t("recipes:details.regions")}
                </Badge>
              </Group>
              
              <ScrollArea h="100%" offsetScrollbars scrollbarSize={6} style={{ flex: 1 }}>
                <Stack gap="xs" pr="xs">
                  {recipe.regions.map((region, index) => (
                    <Card key={region.id} p="xs" radius="md" withBorder>
                      <Group gap="sm" mb="xs">
                        <Box
                          style={{
                            alignItems: "center",
                            backgroundColor: region.color || getRegionColor(theme, index),
                            borderRadius: "50%",
                            color: "white",
                            display: "flex",
                            flexShrink: 0,
                            fontSize: rem(11),
                            fontWeight: 600,
                            height: 20,
                            justifyContent: "center",
                            width: 20,
                          }}
                        >
                          {region.name}
                        </Box>
                        <Tooltip label={`Region ${region.name}`} disabled={region.name.length <= 10}>
                          <Text 
                            fw={500} 
                            size="sm" 
                            style={{ 
                              flex: 1,
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap'
                            }}
                          >
                            Region {region.name}
                          </Text>
                        </Tooltip>
                        <Badge variant="light" size="xs">
                          {region.type === "areaOfInterest" ? "Area" : region.type}
                        </Badge>
                      </Group>
                      <Text size="xs" c="dimmed">
                        {t("recipes:details.pointsDefined", { count: region.points.length })}
                      </Text>
                    </Card>
                  ))}
                </Stack>
              </ScrollArea>
            </Card>
            
            {/* Connections Section - Now takes 50% height */}
            {recipe.connections && recipe.connections.length > 0 && (
              <Card p="lg" radius="md" withBorder style={{ display: 'flex', flex: 1, flexDirection: 'column', minHeight: 0 }}>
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
                          <Group gap="xs" wrap="nowrap" justify="center">
                            <Group gap={6} wrap="nowrap">
                              <Box
                                style={{
                                  alignItems: 'center',
                                  backgroundColor: (sourceRegion as typeof recipe.regions[0] & { color?: string })?.color || theme.colors.gray[6],
                                  borderRadius: '50%',
                                  color: 'white',
                                  display: 'flex',
                                  flexShrink: 0,
                                  fontSize: rem(10),
                                  fontWeight: 700,
                                  height: 18,
                                  justifyContent: 'center',
                                  width: 18,
                                }}
                              >
                                {sourceRegion?.name}
                              </Box>
                              <Tooltip label={`Region ${sourceRegion?.name}`} disabled={!sourceRegion?.name || sourceRegion.name.length <= 5}>
                                <Text 
                                  size="xs" 
                                  c="dimmed"
                                  style={{
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                    whiteSpace: 'nowrap',
                                    maxWidth: '80px'
                                  }}
                                >
                                  Region {sourceRegion?.name}
                                </Text>
                              </Tooltip>
                            </Group>
                            
                            <Box
                              style={{
                                alignItems: 'center',
                                color: theme.colors.blue[5],
                                display: 'flex',
                                gap: rem(4),
                              }}
                            >
                              <Box
                                style={{
                                  backgroundColor: theme.colors.blue[3],
                                  height: 1,
                                  width: 16,
                                }}
                              />
                              <Icons.ChevronRight size={14} />
                            </Box>
                            
                            <Group gap={6} wrap="nowrap">
                              <Box
                                style={{
                                  alignItems: 'center',
                                  backgroundColor: (destRegion as typeof recipe.regions[0] & { color?: string })?.color || theme.colors.gray[6],
                                  borderRadius: '50%',
                                  color: 'white',
                                  display: 'flex',
                                  flexShrink: 0,
                                  fontSize: rem(10),
                                  fontWeight: 700,
                                  height: 18,
                                  justifyContent: 'center',
                                  width: 18,
                                }}
                              >
                                {destRegion?.name}
                              </Box>
                              <Tooltip label={`Region ${destRegion?.name}`} disabled={!destRegion?.name || destRegion.name.length <= 5}>
                                <Text 
                                  size="xs" 
                                  c="dimmed"
                                  style={{
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                    whiteSpace: 'nowrap',
                                    maxWidth: '80px'
                                  }}
                                >
                                  Region {destRegion?.name}
                                </Text>
                              </Tooltip>
                            </Group>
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
                    <Text fw={500} size="lg">{recipe.modelConfig?.name || recipe.modelName}</Text>
                    <Text size="sm" c="dimmed">{t("recipes:modelConfig.version")} {recipe.modelConfig?.version || "v1.0.0"}</Text>
                  </div>
                  <Badge size="sm" color="green" variant="dot">
                    {t("recipes:modelConfig.active")}
                  </Badge>
                </Group>
                
                <Divider />
                
                <Grid gutter="md">
                  <Grid.Col span={6}>
                    <Text size="sm" c="dimmed">{t("recipes:modelConfig.type")}</Text>
                    <Text fw={500}>{t(`recipes:modelConfig.modelTypes.${recipe.modelConfig?.type || "object_detection"}`, { defaultValue: recipe.modelConfig?.type || "object_detection" })}</Text>
                  </Grid.Col>
                  <Grid.Col span={6}>
                    <Text size="sm" c="dimmed">{t("recipes:modelConfig.size")}</Text>
                    <Text fw={500}>{recipe.modelConfig?.size || "N/A"}</Text>
                  </Grid.Col>
                  <Grid.Col span={6}>
                    <Text size="sm" c="dimmed">{t("recipes:modelConfig.totalLabels")}</Text>
                    <Text fw={500}>{recipe.modelConfig?.labels?.length || 0} {t("recipes:modelConfig.configured")}</Text>
                  </Grid.Col>
                  <Grid.Col span={6}>
                    <Text size="sm" c="dimmed">{t("recipes:modelConfig.activeLabels")}</Text>
                    <Text fw={500}>{recipe.modelConfig?.labels?.filter((l: any) => l.enabled).length || 0} {t("recipes:modelConfig.enabled")}</Text>
                  </Grid.Col>
                </Grid>
                
                <Divider />
                
                <div>
                  <Text size="sm" c="dimmed" mb="xs">{t("recipes:modelConfig.modelId")}</Text>
                  <Text size="xs" style={{ fontFamily: 'monospace' }}>{recipe.modelConfig?.id || recipe.modelId}</Text>
                </div>
              </Stack>
            </Card>
          </Grid.Col>

          {/* Detection Labels */}
          <Grid.Col span={{ base: 12, lg: 7 }}>
            <Card withBorder p="lg" h="100%">
              <Stack gap="md" h="100%">
                <div>
                  <Text fw={600} size="lg">{t("recipes:modelConfig.detectionLabels")}</Text>
                  <Text size="sm" c="dimmed">
                    {t("recipes:modelConfig.detectionLabelsDescription")}
                  </Text>
                </div>

                <Box style={{ position: 'relative' }}>
                  <ScrollArea h={400} offsetScrollbars scrollbarSize={6}>
                    <Stack gap="sm" pr="xs">
                      {(recipe.modelConfig?.labels || []).map((label: any) => (
                        <Paper key={label.id} p="md" radius="md" withBorder>
                          <Group gap="md">
                            <Box
                              style={{
                                backgroundColor: label.color,
                                borderRadius: theme.radius.md,
                                flexShrink: 0,
                                height: 32,
                                width: 32,
                              }}
                            />
                            
                            <div style={{ flex: 1 }}>
                              <Group gap="xs" mb={4}>
                                <Text fw={500}>{label.name}</Text>
                                <Badge size="xs" variant="light" color={label.enabled ? "green" : "gray"}>
                                  {label.enabled ? t("recipes:modelConfig.enabled") : t("recipes:modelConfig.disabled")}
                                </Badge>
                              </Group>
                              
                              <Group gap="xl">
                                <Text size="xs" c="dimmed">
                                  {t("recipes:modelConfig.confidence")}: {(label.confidence * 100).toFixed(0)}%
                                </Text>
                                <Text size="xs" c="dimmed">
                                  {t("recipes:modelConfig.minSize")}: {label.width_threshold}x{label.height_threshold}px
                                </Text>
                              </Group>
                            </div>
                          </Group>
                        </Paper>
                      ))}
                    </Stack>
                  </ScrollArea>
                </Box>
              </Stack>
            </Card>
          </Grid.Col>
        </Grid>

        {/* Inference Settings */}
        <Card withBorder p="lg">
          <Title order={4} mb="md">{t("recipes:modelConfig.inferenceSettings")}</Title>
          
          <Grid gutter="md">
            <Grid.Col span={{ base: 12, sm: 6, lg: 3 }}>
              <Text size="sm" c="dimmed">{t("recipes:modelConfig.inferenceStep")}</Text>
              <Text fw={500} size="lg">{recipe.inferenceStep || 5} {t("recipes:modelConfig.frames")}</Text>
            </Grid.Col>
            
            <Grid.Col span={{ base: 12, sm: 6, lg: 3 }}>
              <Text size="sm" c="dimmed">{t("recipes:modelConfig.confidenceThreshold")}</Text>
              <Text fw={500} size="lg">{((recipe.confidenceThreshold || 0.7) * 100).toFixed(0)}%</Text>
            </Grid.Col>
            
            <Grid.Col span={{ base: 12, sm: 6, lg: 3 }}>
              <Text size="sm" c="dimmed">{t("recipes:modelConfig.tracking")}</Text>
              <Badge color={recipe.enableTracking ? "green" : "gray"} variant="filled">
                {recipe.enableTracking ? t("recipes:modelConfig.enabled") : t("recipes:modelConfig.disabled")}
              </Badge>
            </Grid.Col>
            
            <Grid.Col span={{ base: 12, sm: 6, lg: 3 }}>
              <Text size="sm" c="dimmed">{t("recipes:modelConfig.classFilter")}</Text>
              <Text fw={500} size="lg">{recipe.classFilter?.length || 0} {t("recipes:modelConfig.classes")}</Text>
            </Grid.Col>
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
                <Tooltip label={recipe.description} disabled={recipe.description.length <= 100}>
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
                    {recipe.description}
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