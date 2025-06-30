import { FFmpeg } from '@ffmpeg/ffmpeg';
import { fetchFile, toBlobURL } from '@ffmpeg/util';
import {
  ActionIcon,
  Badge,
  Box,
  Button,
  Group,
  Loader,
  Paper,
  Progress,
  Stack,
  Text,
  ThemeIcon,
  Tooltip,
  useComputedColorScheme,
  useMantineTheme,
} from '@mantine/core';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import type { FrameData } from '../../types/recipe';
import { Icons } from '../icons';

interface FFmpegVideoPlayerProps {
  file: File | null;
  onFrameCaptured?: (frame: FrameData) => void;
  width?: number;
  height?: number;
  fastMode?: boolean; // Enable ultra-fast conversion mode
  captionSrc?: string; // Optional caption/subtitle source
  muted?: boolean; // Mute video (defaults to true for accessibility)
}

export function FFmpegVideoPlayer({
  file,
  onFrameCaptured,
  width = 500,
  height = 300,
  fastMode = false,
  captionSrc,
  muted = true,
}: FFmpegVideoPlayerProps) {
  const { t } = useTranslation(['common', 'components']);
  const [loaded, setLoaded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [transcoding, setTranscoding] = useState(false);
  const [transcodeProgress, setTranscodeProgress] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [videoReady, setVideoReady] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState('');
  const [isProcessingFile, setIsProcessingFile] = useState(false);

  const theme = useMantineTheme();
  const computedColorScheme = useComputedColorScheme();
  const isDark = computedColorScheme === 'dark';
  const ffmpegRef = useRef(new FFmpeg());
  const videoRef = useRef<HTMLVideoElement>(null);
  const messageRef = useRef<HTMLParagraphElement>(null);
  const currentFileRef = useRef<File | null>(null);

  // Load FFmpeg core automatically in background
  const loadFFmpeg = useCallback(async () => {
    if (loading || loaded) return;

    setLoading(true);
    setLoadingMessage(t('components:video.processingVideo'));

    try {
      // Check if SharedArrayBuffer is available
      const supportsSharedArrayBuffer = typeof SharedArrayBuffer !== 'undefined';

      // Use single-threaded version if SharedArrayBuffer is not available
      const baseURL = supportsSharedArrayBuffer
        ? 'https://unpkg.com/@ffmpeg/core-mt@0.12.6/dist/esm'
        : 'https://unpkg.com/@ffmpeg/core@0.12.6/dist/esm';

      const ffmpeg = ffmpegRef.current;

      // Listen to log event like in the example
      ffmpeg.on('log', ({ message }) => {
        // Extract more detailed progress information from logs
        const progressMatch = message.match(/time=(\d{2}):(\d{2}):(\d{2}\.\d+)/);
        if (progressMatch && messageRef.current) {
          const time = `${progressMatch[1]}:${progressMatch[2]}:${progressMatch[3]}`;
          setLoadingMessage(t('components:video.converting', { time }));
        }
      });

      setLoadingMessage(t('components:video.loadingFFmpeg'));

      // Load FFmpeg with appropriate configuration
      if (supportsSharedArrayBuffer) {
        // Multi-threaded version
        await ffmpeg.load({
          coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, 'text/javascript'),
          wasmURL: await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, 'application/wasm'),
          workerURL: await toBlobURL(`${baseURL}/ffmpeg-core.worker.js`, 'text/javascript'),
        });
      } else {
        // Single-threaded version (no worker needed)
        await ffmpeg.load({
          coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, 'text/javascript'),
          wasmURL: await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, 'application/wasm'),
        });
      }

      setLoaded(true);
    } catch (error) {
      console.error('Failed to load FFmpeg:', error);
      setLoadingMessage(t('components:video.failedToLoadFFmpeg'));
    } finally {
      setLoading(false);
    }
  }, [loading, loaded, t]);

  const transcode = useCallback(async () => {
    if (!file || !loaded || transcoding || videoReady) {
      return;
    }

    setTranscoding(true);
    setTranscodeProgress(0);
    setLoadingMessage(t('components:video.processingVideo'));

    try {
      const ffmpeg = ffmpegRef.current;

      // Write the input file to FFmpeg's virtual file system
      await ffmpeg.writeFile('input', await fetchFile(file));

      // Use ultra-fast preset for real-time processing with H.264 baseline profile
      const outputFileName = 'output.mp4';
      const ffmpegArgs = fastMode
        ? [
            '-i',
            'input',
            '-c:v',
            'libx264',
            '-preset',
            'ultrafast',
            '-profile:v',
            'baseline',
            '-level',
            '3.0',
            '-pix_fmt',
            'yuv420p',
            '-movflags',
            '+faststart',
            outputFileName,
          ]
        : [
            '-i',
            'input',
            '-c:v',
            'libx264',
            '-preset',
            'fast',
            '-profile:v',
            'high',
            '-level',
            '4.0',
            '-pix_fmt',
            'yuv420p',
            '-movflags',
            '+faststart',
            outputFileName,
          ];

      // Execute FFmpeg with progress tracking
      ffmpeg.on('progress', ({ progress }) => {
        setTranscodeProgress(Math.round(progress * 100));
      });

      setLoadingMessage(t('components:video.converting'));
      await ffmpeg.exec(ffmpegArgs);

      // Read the transcoded file and create a blob URL
      const data = await ffmpeg.readFile(outputFileName);
      const blob = new Blob([data], { type: 'video/mp4' });
      const url = URL.createObjectURL(blob);

      if (videoRef.current) {
        videoRef.current.src = url;
        setVideoReady(true);
        setIsProcessingFile(false);
      }

      // Clean up virtual files
      await ffmpeg.deleteFile('input');
      await ffmpeg.deleteFile(outputFileName);

      setLoadingMessage(t('components:video.ready'));
    } catch (error) {
      console.error('FFmpeg processing failed:', error);
      setLoadingMessage(t('components:video.conversionFailed'));
      setIsProcessingFile(false);
    } finally {
      setTranscoding(false);
    }
  }, [file, loaded, transcoding, videoReady, fastMode, t]);

  // Auto-load FFmpeg when file is provided
  useEffect(() => {
    if (file && !loaded && !loading) {
      loadFFmpeg();
    }
  }, [file, loaded, loading, loadFFmpeg]);

  // Reset state when file changes
  useEffect(() => {
    if (file && file !== currentFileRef.current) {
      currentFileRef.current = file;
      setVideoReady(false);
      setTranscoding(false);
      setTranscodeProgress(0);
      setLoadingMessage('');
      setIsProcessingFile(false);
    }
  }, [file]);

  // Load video files after FFmpeg is ready
  useEffect(() => {
    // Only process if we have a file, FFmpeg is loaded, and we haven't processed this file yet
    if (
      file &&
      loaded &&
      !transcoding &&
      !loading &&
      !videoReady &&
      !isProcessingFile &&
      file === currentFileRef.current
    ) {
      setIsProcessingFile(true);

      if (file.name.endsWith('.mp4')) {
        // For MP4 files, check if they need transcoding based on codec
        const checkAndLoadMP4 = async () => {
          try {
            // Try to load directly first
            const url = URL.createObjectURL(file);
            if (videoRef.current) {
              videoRef.current.src = url;

              // Set up event handlers
              videoRef.current.onloadedmetadata = () => {
                setVideoReady(true);
                setIsProcessingFile(false);
              };

              videoRef.current.onerror = () => {
                // If direct loading fails, process it
                transcode();
              };
            }
          } catch (error) {
            console.error('Error loading video:', error);
            // Fall back to processing
            transcode();
          }
        };

        checkAndLoadMP4();
      } else {
        // For non-MP4 files, always transcode
        transcode();
      }
    }
  }, [file, loaded, transcoding, loading, videoReady, isProcessingFile, transcode]);

  const handleCaptureFrame = () => {
    const video = videoRef.current;

    if (!video || !onFrameCaptured) return;

    try {
      // Create a canvas to capture the frame
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');

      if (!ctx) return;

      canvas.width = width;
      canvas.height = height;

      // Draw current video frame to canvas
      ctx.drawImage(video, 0, 0, width, height);
      const imageDataUrl = canvas.toDataURL('image/png');

      const frame: FrameData = {
        frameTime: video.currentTime,
        imageDataUrl,
        objects: [],
      };

      onFrameCaptured(frame);
    } catch (err) {
      console.error('Frame capture failed:', err);
    }
  };

  const stepFrame = (direction: 'forward' | 'backward') => {
    const video = videoRef.current;
    if (!video) return;

    const stepSize = 1 / 30; // 1 frame at 30fps
    const newTime =
      direction === 'forward' ? video.currentTime + stepSize : video.currentTime - stepSize;

    video.currentTime = Math.max(0, Math.min(newTime, duration));
  };

  // Show placeholder when no file is provided
  if (!file) {
    return (
      <Paper
        withBorder
        p="xl"
        h={height}
        w={width}
        style={{
          alignItems: 'center',
          backgroundColor: isDark ? theme.colors.dark?.[8] : theme.colors.gray[0],
          display: 'flex',
          justifyContent: 'center',
        }}
      >
        <Stack align="center" gap="sm">
          <ThemeIcon size="xl" color="gray" variant="light">
            <Icons.Video size={24} />
          </ThemeIcon>
          <Text c="dimmed" size="sm" ta="center">
            {t('common:video.selectVideoFile')}
          </Text>
        </Stack>
      </Paper>
    );
  }

  // Show loading state
  if (loading || transcoding || (file && !videoReady && isProcessingFile)) {
    return (
      <Paper
        withBorder
        p="xl"
        h={height}
        w={width}
        style={{
          alignItems: 'center',
          backgroundColor: isDark ? theme.colors.dark?.[8] : theme.colors.gray[0],
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
        }}
      >
        <Stack align="center" gap="lg">
          <Loader size="lg" />
          <Box ta="center">
            <Text size="sm" mb={4}>
              {loadingMessage || t('components:video.processing')}
            </Text>
            {transcoding && (
              <Progress value={transcodeProgress} w={200} color="blue" size="sm" animated />
            )}
          </Box>
        </Stack>
      </Paper>
    );
  }

  return (
    <Stack gap="sm" w={width}>
      <Paper withBorder radius="md" style={{ overflow: 'hidden' }}>
        <video
          ref={videoRef}
          width={width}
          height={height}
          controls
          muted={muted}
          style={{ display: 'block' }}
          onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
          onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
        >
          {captionSrc && <track kind="captions" src={captionSrc} label="Captions" />}
        </video>
      </Paper>

      {onFrameCaptured && videoReady && (
        <Group justify="center" gap="xs">
          <Tooltip label={t('components:video.previousFrame')}>
            <ActionIcon variant="light" onClick={() => stepFrame('backward')}>
              <Icons.ChevronLeft size={16} />
            </ActionIcon>
          </Tooltip>

          <Button
            variant="light"
            leftSection={<Icons.Camera size={16} />}
            onClick={handleCaptureFrame}
          >
            {t('components:video.captureFrame')}
          </Button>

          <Tooltip label={t('components:video.nextFrame')}>
            <ActionIcon variant="light" onClick={() => stepFrame('forward')}>
              <Icons.ChevronRight size={16} />
            </ActionIcon>
          </Tooltip>
        </Group>
      )}

      {videoReady && (
        <Group justify="space-between" align="center">
          <Badge variant="light" color="green">
            {t('components:video.ready')}
          </Badge>
          <Text size="xs" c="dimmed">
            {Math.round(currentTime)}s / {Math.round(duration)}s
          </Text>
        </Group>
      )}

      {/* Hidden message element for FFmpeg logs */}
      <p ref={messageRef} style={{ display: 'none' }} />
    </Stack>
  );
}
