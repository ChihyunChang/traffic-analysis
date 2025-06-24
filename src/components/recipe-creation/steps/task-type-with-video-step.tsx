import {
  Box,
  Button,
  Center,
  Grid,
  Group,
  Modal,
  Paper,
  rem,
  ScrollArea,
  Stack,
  Text,
  Textarea,
  TextInput,
  ThemeIcon,
  Title,
  useComputedColorScheme,
  useMantineTheme,
} from '@mantine/core';
import { Dropzone } from '@mantine/dropzone';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Image as KonvaImage, Layer, Stage } from 'react-konva';
import useImage from 'use-image';

import { getTaskTypeColor, RECIPE_TASK_TYPES } from '../../../lib/constants/task-types';
import { useRecipeStore } from '../../../lib/store/recipe-store';
import type { FrameData, TaskType } from '../../../types/recipe';
import { Icons } from '../../icons';
import { UnifiedVideoPlayer } from '../../video-player/unified-video-player';

const DEFAULT_STAGE_WIDTH = 720;
const DEFAULT_STAGE_HEIGHT = 480;
const MAX_STAGE_WIDTH = 800;
const MAX_STAGE_HEIGHT = 600;

export function TaskTypeWithVideoStep() {
  const { t } = useTranslation(['recipes', 'common']);
  const {
    formValues,
    setTaskType,
    setVideo,
    setVideoDimensions,
    setExtractedFrame,
    clearVideoData,
    updateForm,
    setShowNameError,
  } = useRecipeStore();
  const theme = useMantineTheme();
  const computedColorScheme = useComputedColorScheme();
  const isDark = computedColorScheme === 'dark';

  // Modal states
  const [showVideoChangeModal, setShowVideoChangeModal] = useState(false);
  const [showTaskChangeModal, setShowTaskChangeModal] = useState(false);
  const [pendingTaskType, setPendingTaskType] = useState<TaskType | null>(null);

  const showNameError = formValues.showNameError || false;

  // Theme color utility function
  // Calculate stage dimensions based on video dimensions while maintaining aspect ratio
  const calculateStageDimensions = (videoWidth: number, videoHeight: number) => {
    // If video dimensions are smaller than defaults, use video dimensions
    if (videoWidth <= DEFAULT_STAGE_WIDTH && videoHeight <= DEFAULT_STAGE_HEIGHT) {
      return { height: videoHeight, width: videoWidth };
    }

    // Calculate aspect ratio
    const aspectRatio = videoWidth / videoHeight;

    // Calculate dimensions based on constraints
    let width = Math.min(videoWidth, MAX_STAGE_WIDTH);
    let height = width / aspectRatio;

    // If height exceeds max, recalculate based on height constraint
    if (height > MAX_STAGE_HEIGHT) {
      height = MAX_STAGE_HEIGHT;
      width = height * aspectRatio;
    }

    // Ensure minimum dimensions
    width = Math.max(width, DEFAULT_STAGE_WIDTH);
    height = Math.max(height, DEFAULT_STAGE_HEIGHT);

    return {
      height: Math.round(height),
      width: Math.round(width),
    };
  };

  const getThemeColor = (colorPath: string): string => {
    // Parse the color path (e.g., "blue.6" -> theme.colors.blue[6])
    const [colorName, index] = colorPath.split('.');

    // Special handling for theme's other properties
    if (colorName === 'ui') {
      return theme.other?.ui?.[index] ?? colorPath;
    }

    if (colorName === 'backgrounds') {
      return theme.other?.backgrounds?.[index] ?? colorPath;
    }

    if (colorName === 'taskTypes') {
      const path = theme.other?.taskTypes?.[index];
      if (path) {
        // If we have a nested path like "6", recursively resolve it
        return getThemeColor(path);
      }
      return colorPath;
    }

    // Standard color from theme colors
    return theme.colors?.[colorName]?.[Number(index)] || colorPath;
  };

  const [selectedVideoFile, setSelectedVideoFile] = useState<File | null>(
    formValues.videoFile || null
  );
  const [capturedFrame, setCapturedFrame] = useState<FrameData | null>(() => {
    try {
      return formValues.extractedFrame ? JSON.parse(formValues.extractedFrame) : null;
    } catch {
      return null;
    }
  });

  const [konvaImage] = useImage(capturedFrame?.imageDataUrl || '');
  const [videoDimensions, setLocalVideoDimensions] = useState<{ width: number; height: number } | null>(
    null
  );
  const [stageDimensions, setStageDimensions] = useState({
    height: DEFAULT_STAGE_HEIGHT,
    width: DEFAULT_STAGE_WIDTH,
  });

  const taskTypes: Array<{
    color: string;
    description: string;
    icon: React.ReactNode;
    id: TaskType;
    label: string;
    category: 'traffic' | 'train';
  }> = [
    // Traffic Statistics with Road Types
    {
      category: 'traffic',
      color: getTaskTypeColor(RECIPE_TASK_TYPES.TRAFFIC_STATISTICS_STRAIGHT_ROAD),
      description: t(
        'recipes:creation.taskType.descriptions.straightRoad',
        'Traffic analysis on straight road sections'
      ),
      icon: <Icons.ChartBar size={20} />,
      id: RECIPE_TASK_TYPES.TRAFFIC_STATISTICS_STRAIGHT_ROAD as TaskType,
      label: t('recipes:taskType.trafficStatisticsStraightRoad', '車流量統計 - 路段'),
    },
    {
      category: 'traffic',
      color: getTaskTypeColor(RECIPE_TASK_TYPES.TRAFFIC_STATISTICS_INTERSECTION),
      description: t(
        'recipes:creation.taskType.descriptions.crossroad',
        'Traffic analysis at crossroad intersections'
      ),
      icon: <Icons.ChartBar size={20} />,
      id: RECIPE_TASK_TYPES.TRAFFIC_STATISTICS_INTERSECTION as TaskType,
      label: t('recipes:taskType.trafficStatisticsIntersection', '車流量統計 - 十字路口'),
    },
    {
      category: 'traffic',
      color: getTaskTypeColor(RECIPE_TASK_TYPES.TRAFFIC_STATISTICS_T_JUNCTION),
      description: t(
        'recipes:creation.taskType.descriptions.tJunction',
        'Traffic analysis at T-junction intersections'
      ),
      icon: <Icons.ChartBar size={20} />,
      id: RECIPE_TASK_TYPES.TRAFFIC_STATISTICS_T_JUNCTION as TaskType,
      label: t('recipes:taskType.trafficStatisticsTJunction', '車流量統計 - T型路口'),
    },
    // Train Detection Types
    {
      category: 'train',
      color: getTaskTypeColor(RECIPE_TASK_TYPES.TRAIN_DETECTION_TRA),
      description: t(
        'recipes:creation.taskType.descriptions.taiwanRailway',
        'Detect trains on Taiwan Railway tracks'
      ),
      icon: <Icons.Train size={20} />,
      id: RECIPE_TASK_TYPES.TRAIN_DETECTION_TRA as TaskType,
      label: t('recipes:taskType.trainDetectionTRA', '列車偵測 - 台鐵'),
    },
    {
      category: 'train',
      color: getTaskTypeColor(RECIPE_TASK_TYPES.TRAIN_DETECTION_THSR),
      description: t(
        'recipes:creation.taskType.descriptions.highSpeedRail',
        'Detect trains on High-Speed Rail tracks'
      ),
      icon: <Icons.Train size={20} />,
      id: RECIPE_TASK_TYPES.TRAIN_DETECTION_THSR as TaskType,
      label: t('recipes:taskType.trainDetectionTHSR', '列車偵測 - 高鐵'),
    },
    {
      category: 'train',
      color: getTaskTypeColor(RECIPE_TASK_TYPES.TRAIN_DETECTION_METRO),
      description: t('recipes:creation.taskType.descriptions.mrt', 'Detect trains on MRT tracks'),
      icon: <Icons.Train size={20} />,
      id: RECIPE_TASK_TYPES.TRAIN_DETECTION_METRO as TaskType,
      label: t('recipes:taskType.trainDetectionMetro', '列車偵測 - 捷運'),
    },
  ];

  const handleFrameCaptured = (frame: FrameData) => {
    setCapturedFrame(frame);
    setExtractedFrame(JSON.stringify(frame), frame.frameTime, `frame_${Date.now()}.jpg`);
  };

  const handleFileChange = (file: File) => {
    setSelectedVideoFile(file);
    // Generate a temporary ID for the video
    const videoId = `video-${Date.now()}`;
    setVideo(videoId, file);
    // Reset video dimensions when a new file is selected
    setLocalVideoDimensions(null);
    setStageDimensions({
      height: DEFAULT_STAGE_HEIGHT,
      width: DEFAULT_STAGE_WIDTH,
    });
  };

  const handleVideoMetadata = (width: number, height: number) => {
    setLocalVideoDimensions({ height, width });
    // Store video dimensions in the recipe store for use in region setup
    setVideoDimensions(width, height);
    const newStageDimensions = calculateStageDimensions(width, height);
    setStageDimensions(newStageDimensions);
  };

  // Check if step is complete
  // Step completion check (currently unused but may be needed for validation)
  // const isStepComplete = !!(
  //   formValues.taskType &&
  //   formValues.videoId &&
  //   formValues.extractedFrame
  // );

  return (
    <Box>
      <Grid gutter="md">
        <Grid.Col span={{ base: 12, md: 5 }}>
          <Paper
            p="md"
            radius="md"
            withBorder
            style={{
              display: 'flex',
              flexDirection: 'column',
              height: 524,
              overflow: 'hidden',
            }}
          >
            <Stack
              gap="lg"
              style={{
                display: 'flex',
                flex: 1,
                flexDirection: 'column',
              }}
            >
              {/* Basic Information Section */}
              <div style={{ flexShrink: 0 }}>
                <Title order={4} fw={600}>
                  {t('recipes:creation.basicInfo.title', 'Basic Information')}
                </Title>
                <Text size="sm" c="dimmed" mt="xs">
                  {t(
                    'recipes:creation.basicInfo.description',
                    'Provide basic details for this recipe'
                  )}
                </Text>
              </div>
              <Stack gap="sm" style={{ flexShrink: 0 }}>
                <TextInput
                  label={t('recipes:creation.basicInfo.name', 'Recipe Name')}
                  placeholder={t('recipes:creation.basicInfo.namePlaceholder', 'Enter recipe name')}
                  value={formValues.name}
                  onChange={(event) => {
                    updateForm({ name: event.currentTarget.value });
                    if (showNameError && event.currentTarget.value.trim()) {
                      setShowNameError(false);
                    }
                  }}
                  required
                  error={
                    showNameError && !formValues.name.trim()
                      ? t('recipes:creation.basicInfo.nameRequired', 'Recipe name is required')
                      : null
                  }
                  styles={{
                    error: {
                      whiteSpace: 'normal',
                      wordBreak: 'break-word',
                    },
                  }}
                />
                <Textarea
                  label={t('recipes:creation.basicInfo.descriptionLabel', 'Description')}
                  placeholder={t(
                    'recipes:creation.basicInfo.descriptionPlaceholder',
                    'Enter recipe description (optional)'
                  )}
                  value={formValues.description}
                  onChange={(event) => updateForm({ description: event.currentTarget.value })}
                  rows={3}
                  autosize
                  maxRows={5}
                />
              </Stack>

              {/* Task Type Selection */}
              <Stack gap="sm" style={{ flex: 1, minHeight: 0, overflow: 'hidden' }}>
                <div style={{ flexShrink: 0 }}>
                  <Group gap="xs" align="center">
                    <Title order={4} fw={600}>
                      {t('recipes:creation.taskType.title', 'Select Task Type')}
                    </Title>
                    <Text c="red" size="sm">
                      *
                    </Text>
                  </Group>
                  <Text size="sm" c="dimmed" mt="xs">
                    {t(
                      'recipes:creation.taskType.description',
                      'Choose the type of analysis task for this recipe'
                    )}
                  </Text>
                </div>
                <ScrollArea.Autosize mah={200} style={{ flex: 1 }} scrollbarSize={8} type="scroll">
                  <Stack gap="sm">
                    {taskTypes.map((item) => (
                      <Paper
                        key={item.id}
                        p="md"
                        radius="md"
                        withBorder
                        style={{
                          backgroundColor:
                            formValues.taskType === item.id
                              ? isDark
                                ? theme.colors.dark[6]
                                : theme.colors[item.color][0]
                              : undefined,
                          borderColor:
                            formValues.taskType === item.id
                              ? theme.colors[item.color][5]
                              : 'transparent',
                          borderWidth: 2,
                          cursor: 'pointer',
                          transition: 'all 200ms ease',
                        }}
                        onClick={() => {
                          if (formValues.extractedFrame && item.id !== formValues.taskType) {
                            setPendingTaskType(item.id);
                            setShowTaskChangeModal(true);
                          } else {
                            setTaskType(item.id);
                          }
                        }}
                      >
                        <Group wrap="nowrap" align="flex-start">
                          <Box
                            style={{
                              alignItems: 'center',
                              border: `2px solid ${formValues.taskType === item.id ? theme.colors[item.color][5] : theme.colors.gray[4]}`,
                              borderRadius: '50%',
                              display: 'flex',
                              flexShrink: 0,
                              height: rem(20),
                              justifyContent: 'center',
                              width: rem(20),
                            }}
                          >
                            {formValues.taskType === item.id && (
                              <Box
                                style={{
                                  backgroundColor: theme.colors[item.color][5],
                                  borderRadius: '50%',
                                  height: rem(10),
                                  width: rem(10),
                                }}
                              />
                            )}
                          </Box>
                          <ThemeIcon
                            color={item.color}
                            variant={formValues.taskType === item.id ? 'filled' : 'light'}
                            size="md"
                            radius="md"
                          >
                            {item.icon}
                          </ThemeIcon>
                          <Box style={{ flex: 1 }}>
                            <Text fw={formValues.taskType === item.id ? 600 : 500} size="sm">
                              {item.label}
                            </Text>
                            <Text size="xs" c="dimmed" mt={2}>
                              {item.description}
                            </Text>
                          </Box>
                        </Group>
                      </Paper>
                    ))}
                  </Stack>
                </ScrollArea.Autosize>
              </Stack>
            </Stack>
          </Paper>
        </Grid.Col>
        <Grid.Col span={{ base: 12, md: 7 }}>
          <Paper p="md" radius="md" withBorder h={524}>
            <Stack h="100%">
              <div>
                <Title order={4} fw={600}>
                  {t('recipes:creation.importVideo.title', 'Import Video')}
                </Title>
                <Text size="sm" c="dimmed" mt="xs">
                  {formValues.taskType
                    ? t(
                        'recipes:creation.importVideo.description',
                        'Please select a task type first'
                      )
                    : t(
                        'recipes:creation.importVideo.selectTaskFirst',
                        'Please select a task type first'
                      )}
                </Text>
              </div>

              {!formValues.taskType ? (
                <Center style={{ flex: 1, minHeight: 200 }}>
                  <Stack align="center" gap="sm">
                    <ThemeIcon size={64} radius="xl" variant="light" color="gray">
                      <Icons.Video size={32} />
                    </ThemeIcon>
                    <Text size="sm" fw={500} c="dimmed" ta="center">
                      {t(
                        'recipes:creation.importVideo.selectTaskToBegin',
                        'Select a task type to begin video import'
                      )}
                    </Text>
                  </Stack>
                </Center>
              ) : selectedVideoFile ? (
                <Box>
                  <Stack gap="sm">
                    <Group justify="space-between">
                      <Group gap="xs">
                        <Text fw={600}>
                          {capturedFrame
                            ? t('recipes:creation.importVideo.capturedFrame', 'Captured Frame')
                            : t('recipes:creation.importVideo.videoPreview', 'Video Preview')}
                        </Text>
                        {capturedFrame && (
                          <>
                            <Text size="sm" c="dimmed">
                              {t('recipes:creation.importVideo.time', 'Time')}:{' '}
                              {(capturedFrame.frameTime || 0).toFixed(2)}s
                            </Text>
                            <Text size="sm" c="dimmed">
                              •
                            </Text>
                            <Text size="sm" c="dimmed">
                              {stageDimensions.width} × {stageDimensions.height} px
                            </Text>
                          </>
                        )}
                        {!capturedFrame && videoDimensions && (
                          <>
                            <Text size="sm" c="dimmed">
                              {t('recipes:creation.importVideo.videoDimensions', 'Video')}:{' '}
                              {videoDimensions.width} × {videoDimensions.height} px
                            </Text>
                          </>
                        )}
                      </Group>
                      <Group gap="xs">
                        {capturedFrame && (
                          <Button size="xs" variant="subtle" onClick={() => setCapturedFrame(null)}>
                            {t('recipes:creation.importVideo.backToVideo', 'Back to Video')}
                          </Button>
                        )}
                        <Button
                          size="xs"
                          variant="subtle"
                          leftSection={<Icons.Refresh size={14} />}
                          onClick={() => {
                            if (formValues.extractedFrame) {
                              setShowVideoChangeModal(true);
                            } else {
                              setSelectedVideoFile(null);
                              setCapturedFrame(null);
                              setLocalVideoDimensions(null);
                              setStageDimensions({
                                height: DEFAULT_STAGE_HEIGHT,
                                width: DEFAULT_STAGE_WIDTH,
                              });
                              clearVideoData();
                            }
                          }}
                        >
                          {t('recipes:creation.importVideo.changeVideo', 'Change Video')}
                        </Button>
                      </Group>
                    </Group>

                    {/* Show either video or captured frame */}
                    {capturedFrame ? (
                      <Box
                        style={{
                          margin: '0 auto',
                          maxWidth: stageDimensions.width,
                          position: 'relative',
                          width: '100%',
                        }}
                      >
                        <Stage
                          width={stageDimensions.width}
                          height={stageDimensions.height}
                          style={{
                            background: isDark ? getThemeColor('gray.8') : getThemeColor('gray.1'),
                            borderRadius: 8,
                            cursor: 'grab',
                          }}
                        >
                          <Layer>
                            {konvaImage && (
                              <KonvaImage
                                image={konvaImage}
                                width={stageDimensions.width}
                                height={stageDimensions.height}
                              />
                            )}
                          </Layer>
                        </Stage>
                      </Box>
                    ) : (
                      <UnifiedVideoPlayer
                        file={selectedVideoFile}
                        width={stageDimensions.width}
                        height={stageDimensions.height}
                        onFrameCaptured={handleFrameCaptured}
                        onVideoMetadata={handleVideoMetadata}
                        fastMode={true}
                      />
                    )}
                  </Stack>
                </Box>
              ) : (
                <Dropzone
                  onDrop={(files) => handleFileChange(files[0])}
                  accept={{
                    'video/mp4': ['.mp4'],
                    'video/webm': ['.webm'],
                    'video/x-matroska': ['.mkv'],
                  }}
                  maxSize={500 * 1024 * 1024}
                  disabled={!formValues.taskType}
                  styles={(theme) => ({
                    inner: {
                      backgroundColor: 'transparent !important',
                    },
                    root: {
                      '&:hover': formValues.taskType
                        ? {
                            backgroundColor: isDark ? theme.colors.dark[6] : theme.colors.gray[1],
                            borderColor: isDark ? theme.colors.dark[3] : theme.colors.gray[5],
                          }
                        : {},
                      backgroundColor: isDark ? theme.colors.dark[7] : theme.colors.gray[0],
                      border: `1px dashed ${isDark ? theme.colors.dark[4] : theme.colors.gray[4]}`,
                      borderRadius: '8px',
                      cursor: formValues.taskType ? 'pointer' : 'not-allowed',
                      opacity: formValues.taskType ? 1 : 0.6,
                      padding: '24px',
                      transition: 'all 0.2s ease',
                    },
                  })}
                >
                  <Group
                    align="center"
                    justify="center"
                    style={{ flexDirection: 'column', minHeight: 200 }}
                    gap="sm"
                  >
                    <ThemeIcon size={64} radius="xl" variant="light" color="blue">
                      <Icons.Video size={32} />
                    </ThemeIcon>
                    <Stack gap="xs" align="center">
                      <Text size="sm" fw={500}>
                        {t('recipes:creation.importVideo.dragDrop', 'Drag & drop video here')}
                      </Text>
                      <Text size="xs" c="dimmed">
                        {t(
                          'recipes:creation.importVideo.supportedFormats',
                          'Supports MP4, MKV, and WebM formats'
                        )}
                      </Text>
                      <Text size="sm" c="dimmed">
                        {t('recipes:creation.importVideo.or', 'or')}
                      </Text>
                      <Button variant="filled" color="blue" size="sm">
                        {t('recipes:creation.importVideo.browse', 'Browse Files')}
                      </Button>
                    </Stack>
                  </Group>
                </Dropzone>
              )}
            </Stack>
          </Paper>
        </Grid.Col>
      </Grid>

      {/* Confirmation Modals */}
      <Modal
        opened={showVideoChangeModal}
        onClose={() => setShowVideoChangeModal(false)}
        title={t('recipes:creation.changeVideoTitle', 'Change Video?')}
        centered
        size="sm"
      >
        <Stack gap="md">
          <Text size="sm">
            {t(
              'recipes:creation.changeVideoMessage',
              'Changing the video will remove the captured frame. Are you sure you want to continue?'
            )}
          </Text>
          <Group justify="space-between">
            <Button
              variant="outline"
              onClick={() => setShowVideoChangeModal(false)}
              style={{
                borderColor: isDark ? theme.colors.dark[4] : theme.colors.gray[4],
                color: isDark ? theme.colors.gray[3] : theme.colors.gray[7],
              }}
            >
              {t('common:action.cancel', 'Cancel')}
            </Button>
            <Button
              onClick={() => {
                setSelectedVideoFile(null);
                setCapturedFrame(null);
                setLocalVideoDimensions(null);
                setStageDimensions({
                  height: DEFAULT_STAGE_HEIGHT,
                  width: DEFAULT_STAGE_WIDTH,
                });
                clearVideoData();
                setShowVideoChangeModal(false);
              }}
              style={{
                '&:hover': {
                  backgroundColor: theme.colors.red[7],
                },
                backgroundColor: theme.colors.red[6],
              }}
            >
              {t('recipes:creation.changeVideo', 'Change Video')}
            </Button>
          </Group>
        </Stack>
      </Modal>

      <Modal
        opened={showTaskChangeModal}
        onClose={() => {
          setShowTaskChangeModal(false);
          setPendingTaskType(null);
        }}
        title={t('recipes:creation.changeTaskTypeTitle', 'Change Task Type?')}
        centered
        size="sm"
      >
        <Stack gap="md">
          <Text size="sm">
            {t(
              'recipes:creation.changeTaskTypeMessage',
              'Changing the task type will remove the captured frame and video. Are you sure you want to continue?'
            )}
          </Text>
          <Group justify="space-between">
            <Button
              variant="outline"
              onClick={() => {
                setShowTaskChangeModal(false);
                setPendingTaskType(null);
              }}
              style={{
                borderColor: isDark ? theme.colors.dark[4] : theme.colors.gray[4],
                color: isDark ? theme.colors.gray[3] : theme.colors.gray[7],
              }}
            >
              {t('common:action.cancel', 'Cancel')}
            </Button>
            <Button
              onClick={() => {
                if (pendingTaskType) {
                  setTaskType(pendingTaskType);
                  setSelectedVideoFile(null);
                  setCapturedFrame(null);
                  setLocalVideoDimensions(null);
                  setStageDimensions({
                    height: DEFAULT_STAGE_HEIGHT,
                    width: DEFAULT_STAGE_WIDTH,
                  });
                  clearVideoData();
                }
                setShowTaskChangeModal(false);
                setPendingTaskType(null);
              }}
              style={{
                '&:hover': {
                  backgroundColor: theme.colors.red[7],
                },
                backgroundColor: theme.colors.red[6],
              }}
            >
              {t('recipes:creation.changeTaskType', 'Change Task Type')}
            </Button>
          </Group>
        </Stack>
      </Modal>
    </Box>
  );
}
