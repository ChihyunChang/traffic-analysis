import {
  Alert,
  Badge,
  Box,
  Card,
  Code,
  Group,
  ScrollArea,
  Stack,
  Text,
  Title,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Icons } from '@/components/icons';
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
}

export const UnifiedDetectionViewer: React.FC<UnifiedDetectionViewerProps> = ({
  wsUrl,
  detectionType,
  taskId,
  showRawData = true, // Default to true for initial testing
  showDebugPanel = false,
  onDetectionReceived,
}) => {
  const { t } = useTranslation('components');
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

          // Clean up the previous image URL if exists
          if (previousImageUrlRef.current) {
            URL.revokeObjectURL(previousImageUrlRef.current);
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
            URL.revokeObjectURL(previousImageUrlRef.current);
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

        // Clean up the previous image URL if exists
        if (previousImageUrlRef.current) {
          URL.revokeObjectURL(previousImageUrlRef.current);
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

        notifications.show({
          color: 'green',
          message: t('detection.connectedToStream', { type: detectionType }),
          title: t('detection.webSocketConnected'),
        });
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
            message: t('detection.reconnecting', { current: reconnectAttemptsRef.current, max: maxReconnectAttempts }),
            title: t('detection.webSocketDisconnected'),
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
            message: t('detection.maxReconnectReached'),
            title: t('detection.connectionFailed'),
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
  }, [wsUrl, detectionType, handleWebSocketMessage]);

  // Initialize WebSocket connection
  useEffect(() => {
    // Reset reconnection attempts when starting fresh
    reconnectAttemptsRef.current = 0;
    connectWebSocket();

    return () => {
      // Clear any pending reconnection attempts
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
        reconnectTimeoutRef.current = null;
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
  }, [wsUrl, detectionType]); // Only depend on URL and detection type, not the entire connectWebSocket function

  return (
    <Stack gap="md">
      {/* Main Content Grid */}
      <div style={{ display: 'grid', gap: '1rem', gridTemplateColumns: '1fr 400px' }}>
        {/* Left Column - Detection Visualization */}
        <Stack gap="md">
          {/* Connection Error Alert */}
          {!isConnected && lastError && (
            <Alert
              icon={<Icons.AlertCircle size={16} />}
              title={t('detection.connectionError')}
              color="red"
              variant="light"
            >
              <Stack gap="xs">
                <Text size="sm">{lastError}</Text>
                <Text size="sm" c="dimmed">
                  {t('detection.serverInstructions.makeSureRunning', { url: wsUrl })}
                </Text>
                <Text size="sm" c="dimmed">
                  {t('detection.serverInstructions.trainDetection')}
                </Text>
                <Text size="sm" c="dimmed">
                  {t('detection.serverInstructions.trafficStatistics')}
                </Text>
              </Stack>
            </Alert>
          )}

          {/* Canvas Visualization */}
          <Card
            p="md"
            radius="md"
            withBorder
            style={{ display: 'flex', flexDirection: 'column', height: '600px' }}
          >
            <Text size="lg" fw={600} mb="lg">
              {t('detection.detectionVisualization')}
            </Text>
            <Box style={{ flex: 1, position: 'relative' }}>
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
                    title: t('detection.detectionClicked'),
                  });
                }}
              />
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
                <Title order={4}>{t('detection.rawDetectionData')}</Title>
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
                    : `${t('detection.noDataReceived')}\n\n${t('detection.connectionInfo')}:\n- ${t('detection.url')}: ${wsUrl}\n- ${t('detection.connected')}: ${isConnected}\n- ${t('detection.framesReceived')}: ${frameCount}\n- ${t('detection.detectionType')}: ${detectionType}`}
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
