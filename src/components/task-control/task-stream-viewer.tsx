import {
  Badge,
  Box,
  Button,
  Card,
  Center,
  Group,
  Loader,
  Stack,
  Text,
  Title,
  useComputedColorScheme,
  useMantineTheme,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import { UnifiedDetectionViewer } from "@/components/detection/UnifiedDetectionViewer";
import { Icons } from "@/components/icons";
import { useTaskWebSocketOnRunning } from "@/hooks/use-task-websocket";
import { formatDistanceToNow } from "@/lib/utils";

import { type DrawInfo,WebSocketStreamHandler } from "./websocket-stream-handler";

interface TaskStreamViewerProps {
  isTaskRunning: boolean;
  maxHeight?: string;
  demoMode?: boolean;
  onStart?: () => Promise<void>;
  onStop?: () => Promise<void>;
  onRestart?: () => Promise<void>;
  taskStatus?: string;
  isStarting?: boolean;
  isStopping?: boolean;
  isRestarting?: boolean;
  taskStartedAt?: string;
  getStatusColor?: () => string;
  taskProgress?: number;
  taskId?: string;
  taskType?: 'train_detection' | 'traffic_statistics';
}

// Remove duplicate DrawInfo interface since we're importing it from websocket-stream-handler

// Demo video URL - should be placed in public/demo folder
const DEMO_VIDEO_URL = "/demo/traffic-demo.mp4";

// Helper function to construct WebSocket URL based on task type
const getDetectionWebSocketUrl = (taskType: string, taskId: string): string => {
  if (taskType.startsWith('train_detection')) {
    return `ws://192.168.2.22:6001/ws`;
  } else if (taskType.startsWith('traffic_statistics')) {
    return `ws://192.168.2.22:6002/ws`;
  }
  // Fallback URL (shouldn't reach here if properly filtered)
  return `ws://192.168.2.22:6001/ws`;
};

// Helper function to determine detection type
const getDetectionType = (taskType: string): 'train' | 'traffic' => {
  if (taskType.startsWith('train_detection')) {
    return 'train';
  } else if (taskType.startsWith('traffic_statistics')) {
    return 'traffic';
  }
  // Default fallback
  return 'train';
};

export function TaskStreamViewer({
  isTaskRunning,
  maxHeight = "500px",
  demoMode = false,
  onStart,
  onStop,
  onRestart,
  taskStatus = "pending",
  isStarting = false,
  isStopping = false,
  isRestarting = false,
  taskStartedAt,
  getStatusColor,
  taskProgress,
  taskId,
  taskType,
}: TaskStreamViewerProps) {
  const { t } = useTranslation(['common', 'tasks']);
  const theme = useMantineTheme();
  const computedColorScheme = useComputedColorScheme();
  const isDark = computedColorScheme === 'dark';
  
  const [drawInfo, setDrawInfo] = useState<DrawInfo | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const overlayRef = useRef<HTMLCanvasElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const animationFrameRef = useRef<number | undefined>(undefined);
  const [isPlayingDemo, setIsPlayingDemo] = useState(false);
  const demoNotificationShownRef = useRef(false);
  
  // WebSocket connection for real-time video stream
  const { isConnected, lastMessage } = useTaskWebSocketOnRunning(
    taskId,
    taskStatus as 'pending' | 'running' | 'completed' | 'failed' | 'stopped',
    taskType
  );

  // Adjust canvas resolution
  const adjustCanvasResolution = () => {
    if (canvasRef.current) {
      const canvas = canvasRef.current;
      const container = canvas.parentElement;
      if (container) {
        const rect = container.getBoundingClientRect();
        canvas.width = rect.width;
        canvas.height = rect.height;
        canvas.style.width = '100%';
        canvas.style.height = '100%';
      }
    }
    if (overlayRef.current && canvasRef.current) {
      const overlay = overlayRef.current;
      overlay.width = canvasRef.current.width;
      overlay.height = 30;
    }
  };

  // Draw info overlay
  const drawInfoOverlay = useCallback((ctx: CanvasRenderingContext2D) => {
    if (!drawInfo) return;

    const frameCount = drawInfo.frame_count || 0;
    const fps = drawInfo.timing?.processing_fps?.toFixed(1) || "0.0";
    const totalTime = drawInfo.timing?.total_time?.toFixed(1) || "0.0";
    const detectionCount = Object.values(drawInfo.detections || {}).reduce((a, b) => a + b, 0);

    // Background
    ctx.fillStyle = isDark ? "rgba(26, 27, 30, 0.9)" : "rgba(248, 249, 250, 0.9)";
    ctx.fillRect(0, 0, ctx.canvas.width, 30);

    // Text
    ctx.fillStyle = isDark ? "#c1c2c5" : "#495057";
    ctx.font = "14px system-ui, -apple-system, sans-serif";
    ctx.fillText(
      `Frame: ${frameCount}  |  FPS: ${fps}  |  ${totalTime}ms  |  Detections: ${detectionCount}`,
      10,
      20
    );
  }, [drawInfo, isDark]);

  // Render video frame to canvas
  const renderVideoFrame = useCallback(() => {
    if (!videoRef.current || !canvasRef.current) return;
    
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;

    const scale = Math.min(
      canvas.width / video.videoWidth,
      canvas.height / video.videoHeight
    );
    const x = (canvas.width - video.videoWidth * scale) / 2;
    const y = (canvas.height - video.videoHeight * scale) / 2;

    // Clear canvas
    ctx.fillStyle = isDark ? theme.colors.dark?.[8] || "#1a1b1e" : "#f8f9fa";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw video frame
    ctx.drawImage(
      video,
      x,
      y,
      video.videoWidth * scale,
      video.videoHeight * scale
    );

    // Update demo info
    if (demoMode) {
      setDrawInfo({
        detections: {
          bus: Math.floor(Math.random() * 10) + 5,
          car: Math.floor(Math.random() * 50) + 100,
          person: Math.floor(Math.random() * 30) + 20,
          truck: Math.floor(Math.random() * 20) + 10,
        }, 
        frame_count: Math.floor(video.currentTime * 30),
        // Assuming 30fps
timing: {
          processing_fps: 30,
          total_time: 33.3, // 1000/30
        }
      });
      
      // Draw overlay info
      if (overlayRef.current) {
        const overlayCtx = overlayRef.current.getContext("2d");
        if (overlayCtx) {
          overlayCtx.clearRect(0, 0, overlayRef.current.width, overlayRef.current.height);
          drawInfoOverlay(overlayCtx);
        }
      }
    }

    // Continue rendering if playing
    if (isPlayingDemo && !video.paused) {
      animationFrameRef.current = requestAnimationFrame(renderVideoFrame);
    }
  }, [demoMode, drawInfoOverlay, isPlayingDemo, isDark, theme.colors.dark]);


  // Handle stop streaming
  const handleStopStreaming = useCallback(async () => {
    if (taskStatus === "running" && onStop) {
      // Stop the task
      await onStop();
    }
    
    if (demoMode) {
      // Stop demo video
      setIsPlayingDemo(false);
      demoNotificationShownRef.current = false; // Reset notification flag
      if (videoRef.current) {
        videoRef.current.pause();
        videoRef.current.currentTime = 0;
      }
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      setDrawInfo(null);
    }
  }, [taskStatus, onStop, demoMode]);

  // Effect for canvas resize
  useEffect(() => {
    const handleResize = () => {
      adjustCanvasResolution();
    };

    window.addEventListener("resize", handleResize);
    handleResize();

    return () => {
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  // Auto-start/stop based on task status
  useEffect(() => {
    if (isTaskRunning && !isPlayingDemo && demoMode) {
      // Auto-start demo video
      setIsPlayingDemo(true);
      // Need a small delay to ensure video element is ready
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.play().then(() => {
            renderVideoFrame();
            // Show demo mode notification only once
            if (!demoNotificationShownRef.current) {
              demoNotificationShownRef.current = true;
              notifications.show({
                color: "blue",
                icon: <Icons.Video size={16} />,
                message: t('tasks:details.demoMode.message'),
                title: t('tasks:details.demoMode.title'),
              });
            }
          }).catch(() => {
            // Silently fail - video might not exist
            setIsPlayingDemo(false);
          });
        }
      }, 500);
    } else if (!isTaskRunning && isPlayingDemo) {
      // Stop streaming when task stops
      handleStopStreaming();
    }
  }, [isTaskRunning, demoMode, isPlayingDemo, handleStopStreaming, renderVideoFrame, t]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, []);

  // Check if this task supports detection
  const supportsDetection = taskType && (taskType.startsWith('train_detection') || taskType.startsWith('traffic_statistics'));
  
  // Determine if we should show WebSocket stream or demo
  const showWebSocketStream = isTaskRunning && !demoMode && isConnected;
  const showDemoStream = isTaskRunning && demoMode && isPlayingDemo;
  const showStream = showWebSocketStream || showDemoStream;
  
  // Use detection viewer for supported task types
  const shouldUseDetectionViewer = supportsDetection && isTaskRunning && !demoMode && taskId;

  return (
    <Card p="lg" radius="md" withBorder>
      <Group justify="space-between" mb="md">
        <Group gap="sm" align="center">
          <Title order={4}>{t('taskControl.videoStream')}</Title>
          <Badge
            size="lg"
            color={getStatusColor ? getStatusColor() : "gray"}
            variant="light"
            leftSection={
              taskStatus === "running" ? (
                <Loader size={12} color={getStatusColor ? getStatusColor() : "blue"} />
              ) : null
            }
          >
            {taskStatus.toUpperCase()}
          </Badge>
          <Text size="sm" c="dimmed">
            {taskStartedAt && t('taskControl.started', { time: formatDistanceToNow(new Date(taskStartedAt)) })}
          </Text>
          {showWebSocketStream && (
            <Badge size="sm" color="green" variant="dot">
              WebSocket Connected
            </Badge>
          )}
        </Group>
        <Group gap="xs">
          {/* Task Control Buttons */}
          {taskStatus === "not_started" && onStart && (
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
          
          {taskStatus === "running" && onStop && (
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
          
          {(taskStatus === "completed" || taskStatus === "failed" || taskStatus === "stopped") && onRestart && (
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

          {/* Stream Control Buttons - Removed Start Stream button since it's disabled when task is running */}
        </Group>
      </Group>

      <Box style={{ height: `calc(${maxHeight} - 40px)` }}>
        {/* Progress Bar on Top of Video Canvas */}
        {taskProgress !== undefined && taskProgress > 0 && (taskStatus === "running" || taskStatus === "pending") && (
          <div
            style={{
              background: isDark 
                ? "rgba(255, 255, 255, 0.1)" 
                : "rgba(0, 0, 0, 0.05)",
              borderRadius: "3px 3px 0 0",
              height: "6px",
              overflow: "hidden",
              position: "relative",
              width: "100%",
            }}
          >
            <div
              style={{
                background: taskStatus === "running" 
                  ? `linear-gradient(90deg, 
                      #3b82f6 0%, 
                      #2563eb 50%, 
                      #1d4ed8 100%)`
                  : `linear-gradient(90deg, 
                      #60a5fa 0%, 
                      #3b82f6 50%, 
                      #2563eb 100%)`,
                height: "100%",
                overflow: "hidden",
                position: "relative",
                transition: "width 0.5s cubic-bezier(0.4, 0, 0.2, 1)",
                width: `${Math.min(Math.max(taskProgress || 0, 0), 100)}%`,
              }}
            >
              {/* Animated shimmer effect */}
              {taskStatus === "running" && (
                <div
                  style={{
                    animation: "shimmer 2s infinite",
                    background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.4), transparent)",
                    height: "100%",
                    left: "-50%",
                    position: "absolute",
                    top: 0,
                    width: "50%",
                  }}
                />
              )}
            </div>
            
            {/* Pulsing effect for running tasks */}
            {taskStatus === "running" && (
              <div
                style={{
                  animation: "pulse 2s ease-in-out infinite",
                  background: "rgba(59, 130, 246, 0.2)",
                  height: "100%",
                  left: 0,
                  position: "absolute",
                  top: 0,
                  width: "100%",
                }}
              />
            )}
          </div>
        )}
        {/* Use UnifiedDetectionViewer for detection tasks, fallback to original stream viewer */}
        {shouldUseDetectionViewer ? (
          <div style={{ 
            height: taskProgress !== undefined && taskProgress > 0 && (taskStatus === "running" || taskStatus === "pending") 
              ? `calc(100% - 41px)` 
              : `calc(100% - 35px)` 
          }}>
            <UnifiedDetectionViewer
              wsUrl={getDetectionWebSocketUrl(taskType!, taskId)}
              detectionType={getDetectionType(taskType!)}
              taskId={taskId}
              showRawData={false} // Hide raw data in task control panel
              showDebugPanel={false} // Hide debug panel in task control panel
            />
          </div>
        ) : (
          <div
            className={`w-full mx-auto rounded-sm overflow-hidden ${
              isPlayingDemo ? "" : isDark ? "bg-[#25262b]" : "bg-[#dee2e6]"
            }`}
            style={{ 
              height: taskProgress !== undefined && taskProgress > 0 && (taskStatus === "running" || taskStatus === "pending") 
                ? `calc(100% - 41px)` 
                : `calc(100% - 35px)`, 
              position: 'relative' 
            }}
          >
            {/* Add WebSocket stream handler */}
            {showWebSocketStream && (
              <WebSocketStreamHandler
                isConnected={isConnected}
                lastMessage={lastMessage}
                canvasRef={canvasRef}
                overlayRef={overlayRef}
                onDrawInfo={setDrawInfo}
              />
            )}
            
            {!showStream ? (
              <Center h="100%">
                <Box ta="center">
                  {taskStatus === "pending" ? (
                    <Stack align="center" gap="md">
                      <Loader size="xl" color="blue" />
                      <Text size="sm" c="blue" fw={500}>
                        {t('taskControl.waitingForTask')}
                      </Text>
                      <Text size="xs" c="dimmed">
                        {t('taskControl.streamWillStart')}
                      </Text>
                    </Stack>
                  ) : (
                    <>
                      <Icons.Video size={48} color={isDark ? theme.colors.dark?.[3] : theme.colors.gray[6]} />
                      <Text size="sm" c="dimmed" mt="md">
                        {taskStatus === "not_started"
                          ? t('taskControl.startTaskToStream') 
                          : taskStatus === "running" && demoMode 
                          ? t('taskControl.clickStartToStream') 
                          : taskStatus === "running"
                          ? t('taskControl.streamWillStart')
                          : t('taskControl.taskNotRunning')}
                      </Text>
                    </>
                  )}
                </Box>
              </Center>
            ) : (
              <>
                <canvas 
                  ref={canvasRef} 
                  className="block" 
                  style={{ 
                    height: '100%', 
                    objectFit: 'contain', 
                    width: '100%' 
                  }} 
                />
                {demoMode && (
                  <video
                    ref={videoRef}
                    src={DEMO_VIDEO_URL}
                    style={{ display: 'none' }}
                    preload="auto"
                    loop
                    muted
                    onLoadedMetadata={() => {
                      adjustCanvasResolution();
                      if (isPlayingDemo && videoRef.current && !videoRef.current.paused) {
                        renderVideoFrame();
                      }
                    }}
                    onCanPlay={() => {
                      if (isPlayingDemo && videoRef.current) {
                        renderVideoFrame();
                      }
                    }}
                    onPlay={() => {
                      if (isPlayingDemo) {
                        renderVideoFrame();
                      }
                    }}
                    onError={() => {
                      // Don't show notification on initial load, silently fail
                      setIsPlayingDemo(false);
                    }}
                  />
                )}
              </>
            )}
          </div>
        )}
        <div className="mx-auto">
          <canvas
            ref={overlayRef}
            className="w-full"
            style={{ height: "30px" }}
          />
        </div>
      </Box>
    </Card>
  );
}