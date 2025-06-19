import {
  Badge,
  Box,
  Button,
  Card,
  Center,
  Code,
  Group,
  Loader,
  ScrollArea,
  Stack,
  Text,
  Title,
  useComputedColorScheme,
  useMantineTheme,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Icons } from '@/components/icons';
import type { TaskStatus } from '@/lib/validator/task';
import type { DetectionData } from '@/types/detection';
import { isTrafficStatistic, isTrainDetection } from '@/types/detection';

import { EnhancedCanvasViewer } from './EnhancedCanvasViewer';
import { TrafficStatisticsDisplay } from './TrafficStatisticsDisplay';
import { TrainPassageHistory } from './TrainPassageHistory';
import { WebSocketDebugPanel } from './WebSocketDebugPanel';

interface UnifiedDetectionViewerProps {
  wsUrl: string;
  detectionType: 'train' | 'traffic';
  taskId?: string;
  showRawData?: boolean; // For debugging - show raw JSON
  showDebugPanel?: boolean; // Show WebSocket debug info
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
  detectionType,
  taskId,
  showRawData = true, // Default to true for initial testing
  showDebugPanel = false,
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
  const [isConnected, setIsConnected] = useState(false);
  const [frameCount, setFrameCount] = useState(0);
  const [lastError, setLastError] = useState<string | undefined>();
  const [lastMessageTime, setLastMessageTime] = useState<Date | undefined>();
  const [currentFrameUrl, setCurrentFrameUrl] = useState<string | null>(null);

  // Refs
  const socketRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const previousImageUrlRef = useRef<string | null>(null);
  const reconnectAttemptsRef = useRef(0);
  const maxReconnectAttempts = 5;
  const blobUrlCleanupTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Handle detection data based on type
  const handleDetectionData = useCallback(
    (data: DetectionData) => {
      setDetectionData(data);
      setLastMessageTime(new Date());

      // Call testing callback if provided
      onDetectionReceived?.(data);

      // Debug logging
      console.log('Detection data received:', {
        frameIndex: data.frame_index,
        hasResults: !!data.results,
        kind: data.kind,
        results: data.results,
        resultsLength: data.results?.length || 0, // Log the actual results to see the structure
      });
    },
    [onDetectionReceived]
  );

  // Process binary WebSocket message (image + JSON)
  const processBinaryMessage = useCallback(
    async (arrayBuffer: ArrayBuffer) => {
      try {
        // First check if it's just an image (JPEG/PNG signature)
        const uint8Array = new Uint8Array(arrayBuffer);

        // Check for JPEG signature (FF D8 FF)
        if (uint8Array[0] === 0xff && uint8Array[1] === 0xd8 && uint8Array[2] === 0xff) {
          // It's just a JPEG image, create URL and return
          const imageBlob = new Blob([arrayBuffer], { type: 'image/jpeg' });
          const imageUrl = URL.createObjectURL(imageBlob);

          // Clean up the previous image URL if exists (with delay to avoid flashing)
          if (previousImageUrlRef.current) {
            const urlToRevoke = previousImageUrlRef.current;
            // Clear any pending cleanup
            if (blobUrlCleanupTimeoutRef.current) {
              clearTimeout(blobUrlCleanupTimeoutRef.current);
            }
            // Delay the cleanup to allow the canvas to finish loading
            blobUrlCleanupTimeoutRef.current = setTimeout(() => {
              URL.revokeObjectURL(urlToRevoke);
            }, 1000); // 1 second delay
          }

          previousImageUrlRef.current = imageUrl;
          setCurrentFrameUrl(imageUrl);
          return; // No detection data, just image
        }

        // Check for PNG signature (89 50 4E 47)
        if (
          uint8Array[0] === 0x89 &&
          uint8Array[1] === 0x50 &&
          uint8Array[2] === 0x4e &&
          uint8Array[3] === 0x47
        ) {
          const imageBlob = new Blob([arrayBuffer], { type: 'image/png' });
          const imageUrl = URL.createObjectURL(imageBlob);

          if (previousImageUrlRef.current) {
            const urlToRevoke = previousImageUrlRef.current;
            // Clear any pending cleanup
            if (blobUrlCleanupTimeoutRef.current) {
              clearTimeout(blobUrlCleanupTimeoutRef.current);
            }
            // Delay the cleanup to allow the canvas to finish loading
            blobUrlCleanupTimeoutRef.current = setTimeout(() => {
              URL.revokeObjectURL(urlToRevoke);
            }, 1000); // 1 second delay
          }

          previousImageUrlRef.current = imageUrl;
          setCurrentFrameUrl(imageUrl);
          return;
        }

        // Otherwise, try to parse as image + JSON format
        // const dataView = new DataView(arrayBuffer); // Using uint8Array instead

        // Check if we have enough bytes for header
        if (arrayBuffer.byteLength < 8) {
          throw new Error(
            `Message too small for binary format. Got ${arrayBuffer.byteLength} bytes`
          );
        }

        // Read the header: first 8 bytes contain sizes in big-endian format
        // Based on the HTML example:
        // jpegLen = (received[0] << 24) | (received[1] << 16) | (received[2] << 8) | received[3];
        // jsonLen = (received[4] << 24) | (received[5] << 16) | (received[6] << 8) | received[7];

        const jpegLen =
          (uint8Array[0] << 24) | (uint8Array[1] << 16) | (uint8Array[2] << 8) | uint8Array[3];
        const jsonLen =
          (uint8Array[4] << 24) | (uint8Array[5] << 16) | (uint8Array[6] << 8) | uint8Array[7];

        // Validate sizes
        if (jpegLen <= 0 || jsonLen <= 0) {
          throw new Error(`Invalid sizes - JPEG: ${jpegLen}, JSON: ${jsonLen}`);
        }

        if (jpegLen + jsonLen + 8 !== arrayBuffer.byteLength) {
          console.error('Binary format size mismatch:');
          console.error('- Buffer length:', arrayBuffer.byteLength);
          console.error('- JPEG length:', jpegLen);
          console.error('- JSON length:', jsonLen);
          console.error('- Expected total:', jpegLen + jsonLen + 8);
          throw new Error('Binary format size mismatch');
        }

        const imageSize = jpegLen;
        const jsonSize = jsonLen;

        // Validate sizes are reasonable
        if (imageSize > 10 * 1024 * 1024 || jsonSize > 1 * 1024 * 1024) {
          console.error(`Unreasonable sizes detected - image: ${imageSize}, JSON: ${jsonSize}`);
          throw new Error('Invalid message format - sizes too large');
        }

        // Extract JPEG and JSON data following the HTML example
        const jpegStart = 8;
        const jpegEnd = jpegStart + imageSize;
        const jsonStart = jpegEnd;
        const jsonEnd = jsonStart + jsonSize;

        const jpegBytes = arrayBuffer.slice(jpegStart, jpegEnd);
        const jsonBytes = arrayBuffer.slice(jsonStart, jsonEnd);

        // Create image blob and URL
        const imageBlob = new Blob([jpegBytes], { type: 'image/jpeg' });
        const imageUrl = URL.createObjectURL(imageBlob);

        // Decode JSON
        const jsonString = new TextDecoder('utf-8').decode(jsonBytes);

        // Try to parse JSON
        let detectionData: DetectionData;
        try {
          detectionData = JSON.parse(jsonString);
        } catch (parseError) {
          console.error('JSON parse error:', parseError);
          console.error(
            'JSON length:',
            jsonString.length,
            'First 200 chars:',
            jsonString.substring(0, 200)
          );
          console.error(
            'Last 200 chars:',
            jsonString.substring(Math.max(0, jsonString.length - 200))
          );
          throw new Error(`Failed to parse JSON: ${parseError}`);
        }

        // Clean up the previous image URL if exists (with delay to avoid flashing)
        if (previousImageUrlRef.current) {
          const urlToRevoke = previousImageUrlRef.current;
          // Clear any pending cleanup
          if (blobUrlCleanupTimeoutRef.current) {
            clearTimeout(blobUrlCleanupTimeoutRef.current);
          }
          // Delay the cleanup to allow the canvas to finish loading
          blobUrlCleanupTimeoutRef.current = setTimeout(() => {
            URL.revokeObjectURL(urlToRevoke);
          }, 1000); // 1 second delay
        }

        // Store the new image URL
        previousImageUrlRef.current = imageUrl;
        setCurrentFrameUrl(imageUrl);

        // Handle the detection data
        handleDetectionData(detectionData);
      } catch (error) {
        console.error('Error processing binary message:', error);
        throw error;
      }
    },
    [handleDetectionData]
  );

  // Handle WebSocket messages
  const handleWebSocketMessage = useCallback(
    async (event: MessageEvent) => {
      try {
        setFrameCount((prev) => prev + 1);

        if (typeof event.data === 'string') {
          // JSON only format - parse as detection data
          const data: DetectionData = JSON.parse(event.data);
          handleDetectionData(data);
        } else if (event.data instanceof ArrayBuffer) {
          // Binary format (image + JSON) following the HTML example
          await processBinaryMessage(event.data);
        } else if (event.data instanceof Blob) {
          // Convert Blob to ArrayBuffer first
          const arrayBuffer = await event.data.arrayBuffer();
          await processBinaryMessage(arrayBuffer);
        }
      } catch (error) {
        console.error('Error processing WebSocket message:', error);
        setLastError(error instanceof Error ? error.message : 'Unknown error');
      }
    },
    [handleDetectionData, processBinaryMessage]
  );

  // Connect to WebSocket
  const connectWebSocket = useCallback(() => {
    // Prevent duplicate connections
    if (
      socketRef.current?.readyState === WebSocket.OPEN ||
      socketRef.current?.readyState === WebSocket.CONNECTING
    ) {
      console.log('WebSocket already connecting/connected, skipping...');
      return;
    }

    // Validate WebSocket URL
    if (!wsUrl || (!wsUrl.startsWith('ws://') && !wsUrl.startsWith('wss://'))) {
      console.error('Invalid WebSocket URL:', wsUrl);
      setLastError('Invalid WebSocket URL format');
      return;
    }

    console.log(`Connecting to unified detection WebSocket: ${wsUrl}`);

    try {
      const socket = new WebSocket(wsUrl);
      socket.binaryType = 'arraybuffer'; // Match the HTML example
      socketRef.current = socket;

      socket.onopen = () => {
        console.log(`WebSocket connected to ${wsUrl}`);
        setIsConnected(true);
        setLastError(undefined);
        reconnectAttemptsRef.current = 0; // Reset reconnect attempts on successful connection

        // TODO: maybe remove it
        // notifications.show({
        //   color: 'green',
        //   message: t('components:detection.connectedToStream', { type: detectionType }),
        //   title: t('components:detection.webSocketConnected'),
        // });
      };

      socket.onmessage = handleWebSocketMessage;

      socket.onerror = (error) => {
        console.error('WebSocket error:', error);
        setIsConnected(false);
        const errorMessage = `Failed to connect to WebSocket at ${wsUrl}. Make sure the server is running.`;
        setLastError(errorMessage);

        // Don't show notification on every error, it's handled in onclose
      };

      socket.onclose = (event) => {
        console.log('WebSocket disconnected', {
          code: event.code,
          reason: event.reason,
          wasClean: event.wasClean,
        });
        setIsConnected(false);

        // Don't reconnect if it was a normal closure (like page refresh/unmount)
        if (event.code === 1000 || event.code === 1001) {
          console.log('Normal WebSocket closure, not attempting reconnection');
          return;
        }

        // Only attempt reconnection if we haven't exceeded max attempts
        if (reconnectAttemptsRef.current < maxReconnectAttempts) {
          reconnectAttemptsRef.current++;
          console.log(
            `Attempting reconnection ${reconnectAttemptsRef.current}/${maxReconnectAttempts}`
          );

          notifications.show({
            color: 'orange',
            message: t('components:detection.reconnecting', {
              current: reconnectAttemptsRef.current,
              max: maxReconnectAttempts,
            }),
            title: t('components:detection.webSocketDisconnected'),
          });

          // Attempt reconnection after 3 seconds
          reconnectTimeoutRef.current = setTimeout(() => {
            console.log('Executing delayed reconnection...');
            connectWebSocket();
          }, 3000);
        } else {
          console.log('Max reconnection attempts reached');
          notifications.show({
            color: 'red',
            message: t('components:detection.maxReconnectReached'),
            title: t('components:detection.connectionFailed'),
          });
          setLastError('Maximum reconnection attempts reached');
        }
      };
    } catch (error) {
      console.error('Failed to create WebSocket:', error);
      setLastError(
        `Failed to create WebSocket: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
      setIsConnected(false);
    }
  }, [wsUrl, handleWebSocketMessage, t, detectionType]);

  // Initialize WebSocket connection - only when task is running
  useEffect(() => {
    // Only connect if task status is 'running'
    if (taskStatus === 'running') {
      // Reset reconnection attempts when starting fresh
      reconnectAttemptsRef.current = 0;
      connectWebSocket();
    } else {
      // Disconnect if task is not running
      if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
        socketRef.current.close(1000, 'Task not running'); // Normal closure
      }
      setIsConnected(false);
    }

    return () => {
      // Clear any pending reconnection attempts
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
        reconnectTimeoutRef.current = null;
      }
      // Clear any pending blob URL cleanup
      if (blobUrlCleanupTimeoutRef.current) {
        clearTimeout(blobUrlCleanupTimeoutRef.current);
        blobUrlCleanupTimeoutRef.current = null;
      }
      // Close existing connection gracefully
      if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
        socketRef.current.close(1000, 'Component unmounting'); // Normal closure
      }
      // Clean up image URLs
      if (previousImageUrlRef.current) {
        URL.revokeObjectURL(previousImageUrlRef.current);
        previousImageUrlRef.current = null;
      }
    };
  }, [wsUrl, detectionType, taskStatus]); // Added taskStatus dependency

  // Clear detection data when task is not running
  useEffect(() => {
    if (taskStatus !== 'running' && taskStatus !== 'pending') {
      // Clear detection data and frame URLs when task stops
      setDetectionData(null);
      setCurrentFrameUrl(null);
      setFrameCount(0);
      setLastMessageTime(undefined);

      // Clear any pending blob URL cleanup
      if (blobUrlCleanupTimeoutRef.current) {
        clearTimeout(blobUrlCleanupTimeoutRef.current);
        blobUrlCleanupTimeoutRef.current = null;
      }
      // Clean up any existing image URL
      if (previousImageUrlRef.current) {
        URL.revokeObjectURL(previousImageUrlRef.current);
        previousImageUrlRef.current = null;
      }
    }
  }, [taskStatus]);

  // Add CSS animations for progress bar effects
  useEffect(() => {
    if (typeof document !== 'undefined') {
      const styleId = 'progress-animations';
      if (!document.getElementById(styleId)) {
        const style = document.createElement('style');
        style.id = styleId;
        style.textContent = `
          @keyframes shimmer {
            0% { transform: translateX(-100%); }
            100% { transform: translateX(200%); }
          }
          @keyframes pulse {
            0%, 100% { opacity: 0.1; }
            50% { opacity: 0.3; }
          }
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

  return (
    <Stack gap="md">
      {/* Main Content Grid */}
      <div style={{ display: 'grid', gap: '1rem', gridTemplateColumns: '1fr 400px' }}>
        {/* Left Column - Detection Visualization */}
        <Stack gap="md">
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
                <Badge
                  size="lg"
                  color={getStatusColor ? getStatusColor() : 'gray'}
                  variant="light"
                  leftSection={
                    taskStatus === 'running' ? (
                      <Loader size={12} color={getStatusColor ? getStatusColor() : 'blue'} />
                    ) : null
                  }
                >
                  {t(`common:status.${getDisplayStatus()}`).toUpperCase()}
                </Badge>
                {/* {taskStartedAt && (
                  <Text size="sm" c="dimmed">
                    {formatRelativeTime(
                      taskStartedAt,
                      i18n.language === 'zh-TW' ? 'zh-TW' : 'en-US'
                    )}
                  </Text>
                )} */}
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

            {/* Animated Progress Bar */}
            {taskProgress !== undefined &&
              taskProgress > 0 &&
              (taskStatus === 'running' || taskStatus === 'pending') && (
                <div
                  style={{
                    background: isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.05)',
                    borderRadius: '0',
                    height: '6px',
                    overflow: 'hidden',
                    position: 'relative',
                    width: '100%',
                  }}
                >
                  <div
                    style={{
                      background:
                        taskStatus === 'running'
                          ? `linear-gradient(90deg, 
                          #3b82f6 0%, 
                          #2563eb 50%, 
                          #1d4ed8 100%)`
                          : `linear-gradient(90deg, 
                          #60a5fa 0%, 
                          #3b82f6 50%, 
                          #2563eb 100%)`,
                      height: '100%',
                      overflow: 'hidden',
                      position: 'relative',
                      transition: 'width 0.5s cubic-bezier(0.4, 0, 0.2, 1)',
                      width: `${Math.min(Math.max(taskProgress || 0, 0), 100)}%`,
                    }}
                  >
                    {/* Animated shimmer effect */}
                    {taskStatus === 'running' && (
                      <div
                        style={{
                          animation: 'shimmer 2s infinite',
                          background:
                            'linear-gradient(90deg, transparent, rgba(255,255,255,0.4), transparent)',
                          height: '100%',
                          left: '-50%',
                          position: 'absolute',
                          top: 0,
                          width: '50%',
                        }}
                      />
                    )}
                  </div>

                  {/* Pulsing effect for running tasks */}
                  {taskStatus === 'running' && (
                    <div
                      style={{
                        animation: 'pulse 2s ease-in-out infinite',
                        background: 'rgba(59, 130, 246, 0.2)',
                        height: '100%',
                        left: 0,
                        position: 'absolute',
                        top: 0,
                        width: '100%',
                      }}
                    />
                  )}
                </div>
              )}

            <Box style={{ flex: 1, position: 'relative' }}>
              {taskStatus === 'running' ? (
                !isConnected && lastError ? (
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
                    <div
                      style={{ maxWidth: '600px', padding: theme.spacing.xl, textAlign: 'center' }}
                    >
                      <Icons.AlertCircle size={48} color={theme.colors.red[6]} />
                      <Text size="lg" fw={600} c="red" mt="md">
                        {t('components:detection.connectionError')}
                      </Text>
                      <Text size="sm" c="dimmed" mt="md">
                        {lastError}
                      </Text>
                    </div>
                  </div>
                ) : (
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
                    onDetectionClick={(prediction) => {
                      console.log('Detection clicked:', prediction);
                      notifications.show({
                        color: 'blue',
                        message: `${prediction.name} #${prediction.track_id}`,
                        title: t('components:detection.detectionClicked'),
                      });
                    }}
                  />
                )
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

          {/* Debug Panel - only show if enabled */}
          {showDebugPanel && (
            <WebSocketDebugPanel
              wsUrl={wsUrl}
              isConnected={isConnected}
              frameCount={frameCount}
              lastError={lastError}
              lastMessageTime={lastMessageTime}
              onReconnect={connectWebSocket}
            />
          )}

          {/* Raw Data Display (for debugging) */}
          {showRawData && (
            <Card p="md" radius="md" withBorder>
              <Group justify="space-between" mb="md">
                <Title order={4}>{t('components:detection.rawDetectionData')}</Title>
                {detectionData && (
                  <Badge color="gray" variant="light">
                    {detectionData.kind}
                  </Badge>
                )}
              </Group>

              <ScrollArea h={300}>
                <Code block>
                  {detectionData
                    ? JSON.stringify(detectionData, null, 2)
                    : `${t('components:detection.noDataReceived')}\n\n${t('components:detection.connectionInfo')}:\n- ${t('components:detection.url')}: ${wsUrl}\n- ${t('components:detection.connected')}: ${isConnected}\n- ${t('components:detection.framesReceived')}: ${frameCount}\n- ${t('components:detection.detectionType')}: ${detectionType}`}
                </Code>
              </ScrollArea>
            </Card>
          )}
        </Stack>

        {/* Right Column - Results History (Train Passage History for train, Hourly Traffic Statistics for traffic) */}
        <Box>
          {detectionType === 'train' ? (
            <TrainPassageHistory
              results={
                detectionData && isTrainDetection(detectionData) ? detectionData.results : []
              }
            />
          ) : (
            <TrafficStatisticsDisplay
              results={
                detectionData && isTrafficStatistic(detectionData) ? detectionData.results : []
              }
              regions={
                detectionData && isTrafficStatistic(detectionData)
                  ? detectionData.region_and_direction.regions
                  : []
              }
              currentPredictions={detectionData?.predictions || []}
            />
          )}
        </Box>
      </div>
    </Stack>
  );
};
