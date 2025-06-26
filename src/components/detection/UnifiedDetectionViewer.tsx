import {
  Badge,
  Box,
  Button,
  Card,
  Center,
  Group,
  Loader,
  Progress,
  Stack,
  Text,
  Tooltip,
  useComputedColorScheme,
  useMantineTheme,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import React, { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Icons } from '@/components/icons';
import { useWebSocketImproved } from '@/hooks/useWebSocketImproved';
import type { TaskStatus } from '@/lib/validator/task';
import { ConnectionState } from '@/services/websocket';
import type { DetectionData } from '@/types/detection';
import { isTrafficStatistic, isTrainDetection } from '@/types/detection';
import type { TaskType } from '@/types/recipe';

import { EnhancedCanvasViewer } from './EnhancedCanvasViewer';
import { TrafficStatisticsDisplay } from './TrafficStatisticsDisplay';
import { TrainPassageHistory } from './TrainPassageHistory';

interface UnifiedDetectionViewerProps {
  wsUrl: string | null;
  taskType?: TaskType;
  onDetectionReceived?: (data: DetectionData) => void; // Callback for testing
  // Task control props
  taskStatus?: TaskStatus;
  taskProgress?: number;
  getStatusColor?: () => string;
  onStart?: () => void;
  onStop?: () => void;
  onRestart?: () => void;
  isStarting?: boolean;
  isStopping?: boolean;
  isRestarting?: boolean;
}

export const UnifiedDetectionViewer: React.FC<UnifiedDetectionViewerProps> = ({
  wsUrl,
  taskType,
  onDetectionReceived,
  // Task control props
  taskStatus = 'not_started',
  taskProgress = 0,
  getStatusColor,
  onStart,
  onStop,
  onRestart,
  isStarting = false,
  isStopping = false,
  isRestarting = false,
}) => {
  const { t } = useTranslation(['common', 'components', 'tasks', 'taskControl']);
  const theme = useMantineTheme();
  const computedColorScheme = useComputedColorScheme();
  const isDark = computedColorScheme === 'dark';

  // State management
  const [detectionData, setDetectionData] = useState<DetectionData | null>(null);
  const [currentFrameUrl, setCurrentFrameUrl] = useState<string | null>(null);
  const [frameBuffer, setFrameBuffer] = useState<Map<number, string>>(new Map());
  const [lastSyncedFrame, setLastSyncedFrame] = useState<string | null>(null);

  // Handle detection data - memoized without external deps
  const handleDetectionData = useCallback(
    (data: DetectionData) => {
      
      // Use functional update to avoid stale closures
      setDetectionData(data);
      
      // If this detection has a frame_index, try to use the corresponding buffered frame
      if (data.frame_index !== undefined) {
        setFrameBuffer(prevBuffer => {
          const frameUrl = prevBuffer.get(data.frame_index);
          if (frameUrl) {
            setCurrentFrameUrl(frameUrl);
            setLastSyncedFrame(frameUrl);
          } else if (prevBuffer.size > 0) {
            // Fallback: Use the most recent frame if exact match not found
            const latestFrame = Array.from(prevBuffer.entries())
              .sort((a, b) => b[0] - a[0])[0];
            if (latestFrame) {
              setCurrentFrameUrl(latestFrame[1]);
            }
          }
          return prevBuffer;
        });
      }
      
      // Call the callback if provided
      if (onDetectionReceived) {
        onDetectionReceived(data);
      }
    },
    [] // Remove dependency to prevent reconnections
  );

  // Handle frame data - memoized
  const handleFrameData = useCallback((imageUrl: string, frameIndex?: number) => {
    
    // If we have a frame index from detection data, buffer the frame
    if (frameIndex !== undefined) {
      setFrameBuffer(prevBuffer => {
        const newBuffer = new Map(prevBuffer);
        // Keep only last 10 frames to prevent memory issues
        if (newBuffer.size > 10) {
          const oldestKey = Array.from(newBuffer.keys())[0];
          newBuffer.delete(oldestKey);
        }
        newBuffer.set(frameIndex, imageUrl);
        return newBuffer;
      });
    }
    
    // Always update the current frame to ensure something is displayed
    setCurrentFrameUrl(imageUrl);
    
    // If we haven't synced any frames yet, mark this as synced
    if (!lastSyncedFrame && frameIndex !== undefined) {
      setLastSyncedFrame(imageUrl);
    }
  }, [lastSyncedFrame]);

  // Handle socket errors - memoized
  const handleSocketError = useCallback(
    (error: Error) => {
      // Defer notification to avoid render during render
      setTimeout(() => {
        notifications.show({
          color: 'red',
          message: error.message,
          title: t('components:detection.connectionError'),
        });
      }, 0);
    },
    [t]
  );

  // Use improved WebSocket hook
  
  const {
    isConnected,
    isConnecting,
    error,
    state: connectionState,
  } = useWebSocketImproved({
    blobCleanupDelay: 5000,
    enabled: taskStatus === 'running' && !!wsUrl && !isStopping,
    onDetectionData: handleDetectionData,
    onError: handleSocketError,
    onFrameData: handleFrameData,
    reconnectionAttempts: 5,
    reconnectionDelay: 3000,
    url: wsUrl,
    validateMessages: true,
  });
  
  

  // Clear detection data when task is not running or is stopping
  useEffect(() => {
    if ((taskStatus !== 'running' && taskStatus !== 'pending') || isStopping) {
      setDetectionData(null);
      setCurrentFrameUrl(null);
      setFrameBuffer(new Map());
      setLastSyncedFrame(null);
    }
  }, [taskStatus, isStopping]);

  // Add CSS animations for stopped state effects
  useEffect(() => {
    if (typeof document !== 'undefined') {
      const styleId = 'stopped-state-animations';
      if (!document.getElementById(styleId)) {
        const style = document.createElement('style');
        style.id = styleId;
        style.textContent = `
          @keyframes fadeInScale {
            0% {
              opacity: 0;
              transform: scale(0.9);
            }
            100% {
              opacity: 1;
              transform: scale(1);
            }
          }
          .stopped-state-content {
            animation: fadeInScale 0.3s ease-out;
          }
        `;
        document.head.appendChild(style);
      }
    }
  }, []);

  // Determine display status
  const getDisplayStatus = () => {
    if (isStopping && taskStatus === 'stopped') {
      return 'stopping';
    }
    return taskStatus;
  };

  // Determine if we should show the stream
  const showStream = taskStatus === 'running' && isConnected && !error && !isStopping;

  // Helper functions to determine component type based on taskType
  const isTrainDetectionRecipe = (taskType?: TaskType): boolean => {
    return taskType?.startsWith('train_detection') ?? false;
  };

  const isTrafficStatisticRecipe = (taskType?: TaskType): boolean => {
    return taskType?.startsWith('traffic_statistics') ?? false;
  };


  return (
    <Stack gap="md">
      {/* Main Content Grid */}
      <div style={{ display: 'grid', gap: '1rem', gridTemplateColumns: '1fr 432px' }}>
        {/* Left Column - Detection Visualization */}
        <Stack
          gap="md"
          style={{
            maxWidth: '720px',
          }}
        >
          {/* Canvas Visualization with Task Controls */}
          <Card
            p={0}
            radius="md"
            withBorder
            style={{
              display: 'flex',
              flexDirection: 'column',
              height: '600px',
              overflow: 'hidden',
            }}
          >
            {/* Task Control Header */}
            <Group
              justify="space-between"
              p="md"
              style={{
                borderBottom: `1px solid ${isDark ? theme.colors.dark[4] : theme.colors.gray[3]}`,
                minHeight: '70px',
              }}
            >
              <Group gap="sm" align="center">
                <Text size="lg" fw={600}>
                  {t('taskControl.videoStream')}
                </Text>
                <Badge size="lg" color={getStatusColor ? getStatusColor() : 'gray'} variant="light">
                  {t(`common:status.${getDisplayStatus()}`).toUpperCase()}
                </Badge>
              </Group>
              <Group gap="xs">
                {/* Task Control Buttons */}
                {taskStatus === 'not_started' && onStart && (
                  <Button
                    color="green"
                    size="sm"
                    leftSection={<Icons.Play size={16} />}
                    onClick={onStart}
                    loading={isStarting}
                    disabled={isStarting}
                  >
                    {t('tasks:startTask')}
                  </Button>
                )}

                {(taskStatus === 'running' ||
                  taskStatus === 'pending' ||
                  (taskStatus === 'stopped' && isStopping)) &&
                  onStop && (
                    <Button
                      color="orange"
                      size="sm"
                      leftSection={<Icons.PlayerStop size={16} />}
                      onClick={onStop}
                      loading={isStopping}
                      disabled={isStopping}
                    >
                      {t('tasks:stopTask')}
                    </Button>
                  )}

                {(taskStatus === 'completed' ||
                  taskStatus === 'failed' ||
                  (taskStatus === 'stopped' && !isStopping)) &&
                  onRestart && (
                    <Button
                      color="blue"
                      size="sm"
                      leftSection={<Icons.Refresh size={16} />}
                      onClick={onRestart}
                      loading={isRestarting}
                      disabled={isRestarting}
                    >
                      {t('tasks:restartTask')}
                    </Button>
                  )}
              </Group>
            </Group>

            {/* Progress Bar - matching TaskProgressDisplay style */}
            {taskProgress !== undefined && taskProgress > 0 && taskStatus === 'running' && (
              <Tooltip label={`${Math.round(taskProgress)}%`} position="bottom">
                <Progress
                  value={taskProgress}
                  color={getStatusColor ? getStatusColor() : 'blue'}
                  size="md"
                  radius={0}
                  animated={true}
                  aria-label={`Task progress: ${taskProgress}%`}
                />
              </Tooltip>
            )}

            <Box style={{ flex: 1, position: 'relative' }}>
              {showStream ? (
                <EnhancedCanvasViewer
                      detectionData={detectionData}
                      width={
                        detectionData && isTrainDetection(detectionData) && detectionData.image
                          ? detectionData.image.width
                          : 720
                      }
                      height={
                        detectionData && isTrainDetection(detectionData) && detectionData.image
                          ? detectionData.image.height
                          : 480
                      }
                      showOverlay={true}
                      frameImageUrl={currentFrameUrl}
                      enableZoomPan={true}
                      labels={detectionData?.labels}
                      onDetectionClick={(prediction) => {
                        notifications.show({
                          color: 'blue',
                          message: `${prediction.name} #${prediction.track_id}`,
                          title: t('components:detection.detectionClicked'),
                        });
                      }}
                    />
              ) : (
                <div
                  style={{
                    alignItems: 'center',
                    backgroundColor: isDark ? theme.colors.dark[9] : theme.colors.gray[1],
                    borderRadius: theme.radius.md,
                    display: 'flex',
                    height: '100%',
                    justifyContent: 'center',
                    width: '100%',
                  }}
                >
                  <div style={{ padding: theme.spacing.xl, textAlign: 'center' }}>
                    {/* Container Starting State */}
                    {taskStatus === 'running' && !wsUrl && (
                      <>
                        <Loader size={40} color="blue" />
                        <Stack align="center" gap="xs">
                          <Text size="md" fw={500} c={isDark ? 'gray.5' : 'gray.7'} mt="md">
                            {t('tasks:detection.waiting_for_container')}
                          </Text>
                          <Text size="sm" c={isDark ? 'dimmed' : 'gray.6'}>
                            {t('tasks:detection.container_starting')}
                          </Text>
                        </Stack>
                      </>
                    )}

                    {/* Connecting State */}
                    {taskStatus === 'running' &&
                      wsUrl &&
                      (isConnecting || (connectionState === ConnectionState.IDLE && !error)) && (
                        <>
                          <Loader size={40} color="blue" />
                          <Stack align="center" gap="xs">
                            <Text size="md" fw={500} c={isDark ? 'gray.5' : 'gray.7'} mt="md">
                              {t('components:detection.connectingToStream')}
                            </Text>
                            <Text size="sm" c={isDark ? 'dimmed' : 'gray.6'}>
                              {t('components:detection.pleaseWait')}
                            </Text>
                          </Stack>
                        </>
                      )}

                    {/* Connection Error State */}
                    {taskStatus === 'running' &&
                      wsUrl &&
                      connectionState === ConnectionState.ERROR &&
                      error && (
                        <>
                          <Icons.AlertCircle size={48} color={theme.colors.red[6]} />
                          <Text size="lg" fw={600} c="red" mt="md">
                            {t('components:detection.connectionError')}
                          </Text>
                          <Text size="sm" c="dimmed" mt="md">
                            {error.message}
                          </Text>
                        </>
                      )}

                    {taskStatus === 'not_started' && (
                      <Center style={{ flex: 1 }}>
                        <Stack align="center" gap="sm">
                          <div
                            style={{
                              alignItems: 'center',
                              background: isDark
                                ? `linear-gradient(135deg, ${theme.colors.dark[6]}, ${theme.colors.dark[5]})`
                                : 'linear-gradient(135deg, #e9ecef, #f8f9fa)',
                              borderRadius: '50%',
                              display: 'flex',
                              height: 80,
                              justifyContent: 'center',
                              width: 80,
                            }}
                          >
                            <Icons.Play
                              size={40}
                              color={isDark ? theme.colors.dark[3] : '#adb5bd'}
                            />
                          </div>

                          <Text size="md" fw={500} c={isDark ? 'gray.5' : 'gray.7'}>
                            {t('common:taskControl.startTaskToStream')}
                          </Text>
                        </Stack>
                      </Center>
                    )}

                    {taskStatus === 'pending' && (
                      <>
                        <Loader size={40} color="blue" />
                        <Stack align="center" gap="xs">
                          <Text size="md" fw={500} c={isDark ? 'gray.5' : 'gray.7'}>
                            {t('common:taskControl.waitingForTask')}
                          </Text>
                          <Text size="sm" c={isDark ? 'dimmed' : 'gray.6'}>
                            {t('common:taskControl.streamWillStart')}
                          </Text>
                        </Stack>
                      </>
                    )}

                    {(taskStatus === 'completed' ||
                      taskStatus === 'failed' ||
                      taskStatus === 'stopped') && (
                      <Stack align="center" gap="md" className="stopped-state-content">
                        <div
                          style={{
                            alignItems: 'center',
                            background: isDark
                              ? `linear-gradient(135deg, ${theme.colors.dark[6]}, ${theme.colors.dark[5]})`
                              : 'linear-gradient(135deg, #e9ecef, #f8f9fa)',
                            borderRadius: '50%',
                            display: 'flex',
                            height: 80,
                            justifyContent: 'center',
                            width: 80,
                          }}
                        >
                          <Icons.Video
                            size={40}
                            color={isDark ? theme.colors.dark[3] : '#adb5bd'}
                          />
                        </div>
                        <Stack align="center" gap="xs">
                          <Text size="md" fw={500} c={isDark ? 'gray.5' : 'gray.7'}>
                            {taskStatus === 'completed'
                              ? t('common:taskControl.taskCompleted')
                              : taskStatus === 'failed'
                                ? t('common:taskControl.taskFailed')
                                : isStopping
                                  ? t('common:taskControl.taskStopping')
                                  : t('common:taskControl.taskStopped')}
                          </Text>
                          {!isStopping && (
                            <Text size="sm" c={isDark ? 'dimmed' : 'gray.6'}>
                              {t('common:taskControl.restartToStream')}
                            </Text>
                          )}
                        </Stack>
                      </Stack>
                    )}
                  </div>
                </div>
              )}
            </Box>
          </Card>
        </Stack>

        {/* Right Column - Results History (Train Passage History for train, Hourly Traffic Statistics for traffic) */}
        <Box>
          {(() => {
            // If we have taskType, use it to determine the component
            if (taskType) {
              if (isTrainDetectionRecipe(taskType)) {
                return (
                  <TrainPassageHistory
                    results={
                      taskStatus === 'running' && detectionData && isTrainDetection(detectionData) 
                        ? detectionData.results 
                        : []
                    }
                  />
                );
              } else if (isTrafficStatisticRecipe(taskType)) {
                return (
                  <TrafficStatisticsDisplay
                    results={
                      taskStatus === 'running' && detectionData && isTrafficStatistic(detectionData) 
                        ? detectionData.results 
                        : []
                    }
                    regions={
                      taskStatus === 'running' && detectionData && isTrafficStatistic(detectionData)
                        ? detectionData.region_and_direction?.regions ||
                          (detectionData.region_and_direction?.region
                            ? [detectionData.region_and_direction.region]
                            : [])
                        : []
                    }
                    currentPredictions={
                      taskStatus === 'running' && detectionData 
                        ? detectionData.predictions || [] 
                        : []
                    }
                    labels={
                      taskStatus === 'running' && detectionData 
                        ? detectionData.labels 
                        : undefined
                    }
                  />
                );
              }
            }
            
            // Fallback to original logic if no taskType or unknown type
            if (!detectionData || isTrainDetection(detectionData)) {
              return (
                <TrainPassageHistory
                  results={
                    taskStatus === 'running' && detectionData && isTrainDetection(detectionData) 
                      ? detectionData.results 
                      : []
                  }
                />
              );
            } else {
              return (
                <TrafficStatisticsDisplay
                  results={
                    taskStatus === 'running' && detectionData && isTrafficStatistic(detectionData) 
                      ? detectionData.results 
                      : []
                  }
                  regions={
                    taskStatus === 'running' && detectionData && isTrafficStatistic(detectionData)
                      ? detectionData.region_and_direction?.regions ||
                        (detectionData.region_and_direction?.region
                          ? [detectionData.region_and_direction.region]
                          : [])
                      : []
                  }
                  currentPredictions={
                    taskStatus === 'running' && detectionData 
                      ? detectionData.predictions || [] 
                      : []
                  }
                  labels={
                    taskStatus === 'running' && detectionData 
                      ? detectionData.labels 
                      : undefined
                  }
                />
              );
            }
          })()}
        </Box>
      </div>
    </Stack>
  );
};
