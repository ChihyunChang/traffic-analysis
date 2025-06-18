import { useCallback, useEffect, useRef } from 'react';

import type { TaskWebSocketMessage } from '@/lib/websocket/task-websocket-service';

export interface WebSocketStreamHandlerProps {
  isConnected: boolean;
  lastMessage: TaskWebSocketMessage | null;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  overlayRef: React.RefObject<HTMLCanvasElement | null>;
  onDrawInfo?: (info: DrawInfo) => void;
}

export interface DrawInfo {
  timing?: { 
    total_time: number; 
    inference_time?: number; 
    processing_fps?: number;
  };
  frame_count?: number;
  image?: { width: number; height: number };
  detections?: Record<string, number>;
  timestamp?: string;
}

export function WebSocketStreamHandler({
  isConnected,
  lastMessage,
  canvasRef,
  overlayRef,
  onDrawInfo,
}: WebSocketStreamHandlerProps) {
  const imageRef = useRef<HTMLImageElement | null>(null);

  // Create and cache image element
  useEffect(() => {
    if (!imageRef.current) {
      imageRef.current = new Image();
      imageRef.current.onload = () => {
        drawFrame();
      };
    }
  }, []);

  // Draw frame to canvas
  const drawFrame = useCallback(() => {
    if (!canvasRef.current || !imageRef.current) return;
    
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    const img = imageRef.current;
    
    // Calculate scaling to fit canvas while maintaining aspect ratio
    const scale = Math.min(
      canvas.width / img.width,
      canvas.height / img.height
    );
    const x = (canvas.width - img.width * scale) / 2;
    const y = (canvas.height - img.height * scale) / 2;

    // Clear canvas
    ctx.fillStyle = '#1a1b1e';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw image
    ctx.drawImage(
      img,
      x,
      y,
      img.width * scale,
      img.height * scale
    );
  }, [canvasRef]);

  // Handle WebSocket messages
  useEffect(() => {
    if (!lastMessage || !isConnected) return;

    // Handle different message types
    if (lastMessage.type === 'task_progress' && lastMessage.data) {
      const data = lastMessage.data;
      
      // Handle video frame data
      if (data.frame) {
        // Assuming frame is base64 encoded image
        const frameData = data.frame as string;
        if (imageRef.current && frameData.startsWith('data:image')) {
          imageRef.current.src = frameData;
        }
      }
      
      // Handle detection info
      if (data.detections || data.timing) {
        const drawInfo: DrawInfo = {
          detections: data.detections as Record<string, number>,
          frame_count: data.frame_count as number,
          image: data.image as { width: number; height: number },
          timestamp: lastMessage.timestamp,
          timing: data.timing as DrawInfo['timing'],
        };
        
        onDrawInfo?.(drawInfo);
        
        // Draw overlay info
        if (overlayRef.current && drawInfo) {
          const overlayCtx = overlayRef.current.getContext('2d');
          if (overlayCtx) {
            drawInfoOverlay(overlayCtx, drawInfo);
          }
        }
      }
    }
  }, [lastMessage, isConnected, onDrawInfo, overlayRef]);

  // Draw info overlay
  const drawInfoOverlay = (ctx: CanvasRenderingContext2D, drawInfo: DrawInfo) => {
    if (!drawInfo) return;

    const frameCount = drawInfo.frame_count || 0;
    const fps = drawInfo.timing?.processing_fps?.toFixed(1) || "0.0";
    const totalTime = drawInfo.timing?.total_time?.toFixed(1) || "0.0";
    const detectionCount = drawInfo.detections 
      ? Object.values(drawInfo.detections).reduce((a, b) => a + b, 0)
      : 0;

    // Clear overlay
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);

    // Background
    ctx.fillStyle = "rgba(26, 27, 30, 0.9)";
    ctx.fillRect(0, 0, ctx.canvas.width, 30);

    // Text
    ctx.fillStyle = "#c1c2c5";
    ctx.font = "14px system-ui, -apple-system, sans-serif";
    ctx.fillText(
      `Frame: ${frameCount}  |  FPS: ${fps}  |  ${totalTime}ms  |  Detections: ${detectionCount}`,
      10,
      20
    );
  };

  // Cleanup
  useEffect(() => {
    return () => {
      if (imageRef.current) {
        imageRef.current.src = '';
      }
    };
  }, []);

  return null; // This is a handler component, no UI
}