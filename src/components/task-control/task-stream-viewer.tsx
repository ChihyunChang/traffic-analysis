import {
  Badge,
  Box,
  Button,
  Card,
  Center,
  Group,
  Loader,
  Text,
  Title,
  useComputedColorScheme,
  useMantineTheme,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import { Icons } from "@/components/icons";
import { useTaskStream } from "@/lib/websocket/task-stream";
import { formatDistanceToNow } from "@/lib/utils";
import type { TaskWebSocketEvent } from "@/types/task-websocket";

interface TaskStreamViewerProps {
  taskId: string;
  websocketUrl?: string;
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
  wsConnected?: boolean;
  progress?: any;
  formatETA?: (seconds: number) => string;
  getStatusColor?: () => string;
}

interface DrawInfo {
  timing?: { total_time: number; inference_time?: number; processing_fps?: number };
  frame_count?: number;
  image?: { width: number; height: number };
  detections?: Record<string, number>;
}

// Demo video URL - should be placed in public/demo folder
const DEMO_VIDEO_URL = "/demo/traffic-demo.mp4";

export function TaskStreamViewer({
  taskId,
  websocketUrl,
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
  wsConnected = false,
  progress,
  formatETA,
  getStatusColor,
}: TaskStreamViewerProps) {
  const { t } = useTranslation('common');
  const theme = useMantineTheme();
  const computedColorScheme = useComputedColorScheme();
  const isDark = computedColorScheme === 'dark';
  
  const [isManuallyStarted, setIsManuallyStarted] = useState(false);
  const [drawInfo, setDrawInfo] = useState<DrawInfo | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const overlayRef = useRef<HTMLCanvasElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const animationFrameRef = useRef<number | undefined>(undefined);
  const [isPlayingDemo, setIsPlayingDemo] = useState(false);

  // WebSocket hook
  const {
    isStreaming,
    blobUrl,
    startStreaming,
    stopStreaming
  } = useTaskStream({
    url: websocketUrl,
    taskId,
    autoConnect: false,
    onMessage: handleWebSocketMessage,
    onOpen: () => {
      notifications.show({
        color: "green",
        icon: <Icons.Wifi size={16} />,
        message: t('taskControl.videoStreamConnected'),
        title: t('taskControl.streamingStarted'),
      });
    },
    onError: () => {
      notifications.show({
        color: "red",
        icon: <Icons.Wifi size={16} />,
        message: t('taskControl.streamConnectionError'),
        title: t('taskControl.streamError'),
      });
    },
  });

  // Handle WebSocket messages
  function handleWebSocketMessage(data: TaskWebSocketEvent | Blob) {
    if (data instanceof Blob) {
      // Binary frame is handled by blobUrl
      return;
    }

    // Handle JSON messages
    if (data.type === 'progress' && data.data) {
      setDrawInfo({
        frame_count: data.data.currentFrame,
        detections: data.data.detections,
        timing: {
          total_time: 1000 / data.data.fps, // Convert FPS to ms
          processing_fps: data.data.fps,
        },
        image: { width: 1920, height: 1080 } // Default values, update based on actual
      });
    }
  }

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

  // Render frame on canvas
  const renderFrame = () => {
    if (!canvasRef.current || !imageRef.current || !imageRef.current.complete) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;

    const scale = Math.min(
      canvas.width / imageRef.current.width,
      canvas.height / imageRef.current.height
    );
    const x = (canvas.width - imageRef.current.width * scale) / 2;
    const y = (canvas.height - imageRef.current.height * scale) / 2;

    // Clear canvas with dark background
    ctx.fillStyle = isDark ? theme.colors.dark?.[8] || "#1a1b1e" : "#f8f9fa";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw image
    ctx.drawImage(
      imageRef.current,
      x,
      y,
      imageRef.current.width * scale,
      imageRef.current.height * scale
    );

    // Draw overlay info
    if (overlayRef.current && drawInfo) {
      const overlayCtx = overlayRef.current.getContext("2d");
      if (overlayCtx) {
        overlayCtx.clearRect(0, 0, overlayRef.current.width, overlayRef.current.height);
        drawInfoOverlay(overlayCtx);
      }
    }
  };

  // Draw info overlay
  const drawInfoOverlay = (ctx: CanvasRenderingContext2D) => {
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
  };

  // Render video frame to canvas
  const renderVideoFrame = () => {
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
        frame_count: Math.floor(video.currentTime * 30), // Assuming 30fps
        timing: {
          processing_fps: 30,
          total_time: 33.3, // 1000/30
        },
        detections: {
          car: Math.floor(Math.random() * 50) + 100,
          truck: Math.floor(Math.random() * 20) + 10,
          bus: Math.floor(Math.random() * 10) + 5,
          person: Math.floor(Math.random() * 30) + 20,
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
  };

  // Handle start streaming
  const handleStartStreaming = async () => {
    if (taskStatus === "pending" && onStart) {
      // Start the task first
      await onStart();
    } else {
      // Just start streaming
      setIsManuallyStarted(true);
      
      if (demoMode) {
        // Demo mode: play demo video
        setIsPlayingDemo(true);
        if (videoRef.current) {
          videoRef.current.play().catch(err => {
            console.error('Error playing video:', err);
            notifications.show({
              color: 'red',
              message: t('taskControl.demoPlaybackError'),
              title: t('taskControl.demoError'),
            });
          });
        }
        notifications.show({
          color: "blue",
          icon: <Icons.Video size={16} />,
          message: t('taskControl.demoModeActive'),
          title: t('taskControl.demoStarted'),
        });
      } else {
        // Real mode: connect to WebSocket
        startStreaming();
      }
    }
  };

  // Handle stop streaming
  const handleStopStreaming = async () => {
    if (taskStatus === "running" && onStop) {
      // Stop the task
      await onStop();
    }
    
    setIsManuallyStarted(false);
    
    if (demoMode) {
      // Stop demo video
      setIsPlayingDemo(false);
      if (videoRef.current) {
        videoRef.current.pause();
        videoRef.current.currentTime = 0;
      }
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      setDrawInfo(null);
    } else {
      // Stop WebSocket stream
      stopStreaming();
    }
  };

  // Effect for blob URL changes
  useEffect(() => {
    if (blobUrl && !imageRef.current) {
      imageRef.current = new Image();
    }

    if (blobUrl && imageRef.current) {
      const oldSrc = imageRef.current.src;
      imageRef.current.onload = () => {
        if (oldSrc && oldSrc.startsWith("blob:")) {
          URL.revokeObjectURL(oldSrc);
        }
        renderFrame();
      };
      imageRef.current.src = blobUrl;
    }
  }, [blobUrl]);

  // Effect for canvas resize
  useEffect(() => {
    const handleResize = () => {
      adjustCanvasResolution();
      if (imageRef.current && imageRef.current.complete) {
        renderFrame();
      }
    };

    window.addEventListener("resize", handleResize);
    handleResize();

    return () => {
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  // Auto-start/stop based on task status
  useEffect(() => {
    if (isTaskRunning && !isStreaming && !isPlayingDemo && !isManuallyStarted) {
      // Auto-start streaming when task starts running
      console.log('Auto-starting stream, demoMode:', demoMode);
      if (demoMode) {
        // Auto-start demo video
        console.log('Starting demo video...');
        setIsPlayingDemo(true);
        setIsManuallyStarted(true);
        // Need a small delay to ensure video element is ready
        setTimeout(() => {
          if (videoRef.current) {
            console.log('Playing video...');
            videoRef.current.play().then(() => {
              console.log('Video playing, starting render loop');
              renderVideoFrame();
            }).catch(err => {
              console.error('Error playing video:', err);
              notifications.show({
                color: 'red',
                message: t('taskControl.demoPlaybackError'),
                title: t('taskControl.demoError'),
              });
            });
          }
        }, 500);
      } else if (websocketUrl) {
        // Auto-start WebSocket streaming
        setIsManuallyStarted(true);
        startStreaming();
      }
    } else if (!isTaskRunning && (isStreaming || isPlayingDemo)) {
      // Stop streaming when task stops
      handleStopStreaming();
    }
  }, [isTaskRunning, websocketUrl, isStreaming, isPlayingDemo, demoMode, isManuallyStarted]);


  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      if (imageRef.current) {
        imageRef.current.src = "";
        imageRef.current = null;
      }
    };
  }, []);

  const getStartButtonDisabled = () => {
    if (taskStatus === "pending") {
      return isStarting;
    }
    if (demoMode) {
      return !isTaskRunning || isPlayingDemo;
    }
    return !websocketUrl || !isTaskRunning || isStreaming;
  };

  const getStopButtonDisabled = () => {
    if (taskStatus === "running" && onStop) {
      return isStopping;
    }
    if (demoMode) {
      return !isPlayingDemo;
    }
    return !isStreaming;
  };

  const isStartDisabled = getStartButtonDisabled();
  const isStopDisabled = getStopButtonDisabled();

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
          {wsConnected && taskStatus === "running" && (
            <Badge
              color="green"
              variant="dot"
              size="sm"
              leftSection={<Icons.Wifi size={12} />}
            >
              {t('taskControl.realtimeData')}
            </Badge>
          )}
          <Text size="sm" c="dimmed">
            {taskStartedAt && t('taskControl.started', { time: formatDistanceToNow(new Date(taskStartedAt)) })}
          </Text>
        </Group>
        <Group gap="xs">
          {progress && taskStatus === "running" && formatETA && (
            <Group gap="xs">
              <Text size="sm" fw={500}>{t('taskControl.eta')}</Text>
              <Text size="sm">{formatETA(progress.eta)}</Text>
            </Group>
          )}
          {taskStatus === "pending" && (
            <Button
              color="green"
              size="sm"
              leftSection={<Icons.PlayerPlay size={16} />}
              onClick={handleStartStreaming}
              disabled={isStartDisabled}
              loading={isStarting}
            >
              {t('taskControl.startTask')}
            </Button>
          )}
          
          {taskStatus === "running" && (
            <>
              <Button
                color="green"
                size="sm"
                leftSection={<Icons.PlayerPlay size={16} />}
                onClick={handleStartStreaming}
                disabled={isStartDisabled}
                loading={false}
              >
                {t('taskControl.startStream')}
              </Button>
              <Button
                color="yellow"
                variant="outline"
                size="sm"
                leftSection={<Icons.Pause size={16} />}
                onClick={onStop}
                loading={isStopping}
                disabled={isStopping}
              >
                {t('taskControl.pause')}
              </Button>
              <Button
                color="red"
                size="sm"
                leftSection={<Icons.PlayerStop size={16} />}
                onClick={handleStopStreaming}
                disabled={isStopDisabled}
                loading={isStopping}
              >
                {t('taskControl.stop')}
              </Button>
            </>
          )}
          
          {(taskStatus === "completed" || taskStatus === "failed" || taskStatus === "stopped") && (
            <Button
              color="blue"
              size="sm"
              leftSection={<Icons.Refresh size={16} />}
              onClick={onRestart}
              loading={isRestarting}
              disabled={isRestarting}
            >
              {t('taskControl.restart')}
            </Button>
          )}
        </Group>
      </Group>

      <Box style={{ height: `calc(${maxHeight} - 40px)` }}>
        <div
          className={`w-full mx-auto rounded-sm overflow-hidden ${
            isStreaming || isPlayingDemo ? "" : isDark ? "bg-[#25262b]" : "bg-[#dee2e6]"
          }`}
          style={{ height: `calc(100% - 35px)`, position: 'relative' }}
        >
          {(!isStreaming && !blobUrl && !isPlayingDemo) ? (
            <Center h="100%">
              <Box ta="center">
                <Icons.Video size={48} color={isDark ? theme.colors.dark?.[3] : theme.colors.gray[6]} />
                <Text size="sm" c="dimmed" mt="md">
                  {isTaskRunning ? t('taskControl.clickStartToStream') : t('taskControl.waitingForTask')}
                </Text>
              </Box>
            </Center>
          ) : (
            <>
              <canvas 
                ref={canvasRef} 
                className="block" 
                style={{ 
                  width: '100%', 
                  height: '100%', 
                  objectFit: 'contain' 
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
                    console.log('Video metadata loaded');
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
                  onError={(e) => {
                    console.error('Demo video error:', e);
                    notifications.show({
                      color: 'yellow',
                      message: 'Demo video not found. Please add traffic-demo.mp4 to public/demo folder.',
                      title: 'Demo Setup Required'
                    });
                  }}
                />
              )}
            </>
          )}
        </div>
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