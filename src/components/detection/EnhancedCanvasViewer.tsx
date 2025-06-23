import { ActionIcon, Box, Group } from '@mantine/core';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Icons } from '@/components/icons';
import type { BasePrediction, DetectionData, TrafficRegion } from '@/types/detection';
import { isTrafficStatistic, isTrainDetection } from '@/types/detection';

// Helper function to determine cursor style based on zoom and drag state
const getCursorStyle = (enableZoomPan: boolean, isDragging: boolean): string => {
  if (!enableZoomPan) return 'default';
  return isDragging ? 'grabbing' : 'grab';
};

interface EnhancedCanvasViewerProps {
  detectionData: DetectionData | null;
  width?: number;
  height?: number;
  showOverlay?: boolean;
  frameImageUrl?: string | null;
  onDetectionClick?: (prediction: BasePrediction) => void;
  enableZoomPan?: boolean;
  labels?: Array<{
    name: string;
    color: string;
  }>;
}

interface Transform {
  scale: number;
  offsetX: number;
  offsetY: number;
}

export const EnhancedCanvasViewer: React.FC<EnhancedCanvasViewerProps> = ({
  detectionData,
  width = 720,
  height = 480,
  showOverlay = true,
  frameImageUrl,
  onDetectionClick,
  enableZoomPan = true,
  labels,
}) => {
  const { t } = useTranslation('components');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const overlayRef = useRef<HTMLCanvasElement | null>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const [imageLoaded, setImageLoaded] = useState(false);

  // Transform state for zoom/pan
  const [transform, setTransform] = useState<Transform>({
    offsetX: 0,
    offsetY: 0,
    scale: 1,
  });

  // Drag state
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

  // Hover state for regions
  const [hoveredRegion, setHoveredRegion] = useState<string | null>(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

  // Image cache
  const imageCache = useMemo(() => new Map<string, HTMLImageElement>(), []);

  // Create label color map from labels prop
  const labelColorMap = useMemo(() => {
    const colorMap: Record<string, string> = {};
    if (labels) {
      labels.forEach((label) => {
        colorMap[label.name] = label.color;
      });
    }
    return colorMap;
  }, [labels]);

  // Load frame image when URL changes
  useEffect(() => {
    if (frameImageUrl && frameImageUrl.startsWith('blob:')) {
      // Check if this is a valid blob URL
      // Check cache first
      const cachedImage = imageCache.get(frameImageUrl);
      if (cachedImage && cachedImage.complete && cachedImage.naturalWidth > 0) {
        imageRef.current = cachedImage;
        setImageLoaded(true);
        return;
      }

      const img = new Image();

      // Set up handlers before setting src
      img.onload = () => {
        // Verify the image actually loaded
        if (img.complete && img.naturalWidth > 0) {
          imageRef.current = img;
          imageCache.set(frameImageUrl, img);
          setImageLoaded(true);

          // Clean up old cached images (keep last 10)
          if (imageCache.size > 10) {
            const firstKey = imageCache.keys().next().value;
            if (firstKey && firstKey !== frameImageUrl) {
              imageCache.delete(firstKey);
            }
          }
        }
      };

      img.onerror = () => {
        // Only log actual errors, not revoked blob URLs
        if (frameImageUrl && !frameImageUrl.startsWith('blob:')) {
          console.warn('Failed to load frame image:', frameImageUrl);
        }
        setImageLoaded(false);

        // Remove from cache if it exists
        if (imageCache.has(frameImageUrl)) {
          imageCache.delete(frameImageUrl);
        }
      };

      // Try to load the image
      try {
        img.src = frameImageUrl;
      } catch (error) {
        console.warn('Error setting image src:', error);
        setImageLoaded(false);
      }
    } else if (frameImageUrl) {
      // Non-blob URL - this might be a regular HTTP URL which is also valid
      const img = new Image();

      img.onload = () => {
        if (img.complete && img.naturalWidth > 0) {
          imageRef.current = img;
          setImageLoaded(true);
        }
      };

      img.onerror = () => {
        console.warn('Failed to load image from URL:', frameImageUrl);
        setImageLoaded(false);
      };

      try {
        img.src = frameImageUrl;
      } catch (error) {
        console.warn('Error setting image src:', error);
        setImageLoaded(false);
      }
    } else {
      imageRef.current = null;
      setImageLoaded(false);
    }
  }, [frameImageUrl, imageCache]);

  // Reset zoom/pan
  const resetTransform = useCallback(() => {
    setTransform({ offsetX: 0, offsetY: 0, scale: 1 });
  }, []);

  // Zoom in
  const zoomIn = useCallback(() => {
    setTransform((prev) => ({
      ...prev,
      offsetX: prev.offsetX,
      offsetY: prev.offsetY,
      scale: Math.min(prev.scale * 1.2, 5),
    }));
  }, []);

  // Zoom out
  const zoomOut = useCallback(() => {
    setTransform((prev) => ({
      ...prev,
      offsetX: prev.offsetX,
      offsetY: prev.offsetY,
      scale: Math.max(prev.scale / 1.2, 0.5),
    }));
  }, []);

  // Handle wheel zoom
  const handleWheel = useCallback(
    (e: WheelEvent) => {
      if (!enableZoomPan) return;
      e.preventDefault();

      const delta = e.deltaY > 0 ? 0.9 : 1.1;
      const newScale = Math.min(Math.max(transform.scale * delta, 0.5), 5);

      // Zoom towards mouse position
      const rect = canvasRef.current?.getBoundingClientRect();
      if (rect) {
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;

        const scaleRatio = newScale / transform.scale;
        const newOffsetX = mouseX - (mouseX - transform.offsetX) * scaleRatio;
        const newOffsetY = mouseY - (mouseY - transform.offsetY) * scaleRatio;

        setTransform({
          offsetX: newOffsetX,
          offsetY: newOffsetY,
          scale: newScale,
        });
      }
    },
    [enableZoomPan, transform]
  );

  // Helper function to convert hex color to RGB
  const hexToRgb = (hex: string): { r: number; g: number; b: number } => {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result
      ? {
          b: parseInt(result[3], 16),
          g: parseInt(result[2], 16),
          r: parseInt(result[1], 16),
        }
      : { b: 0, g: 255, r: 0 }; // Default to green if parsing fails
  };

  // Mouse event handlers
  // Check if a point is inside a polygon (moved before handleMouseMove)
  const isPointInPolygon = useCallback((point: { x: number; y: number }, polygon: number[][]) => {
    let inside = false;
    for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
      const xi = polygon[i][0],
        yi = polygon[i][1];
      const xj = polygon[j][0],
        yj = polygon[j][1];

      const intersect =
        yi > point.y !== yj > point.y && point.x < ((xj - xi) * (point.y - yi)) / (yj - yi) + xi;
      if (intersect) inside = !inside;
    }
    return inside;
  }, []);

  const handleMouseDown = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (!enableZoomPan) return;

      setIsDragging(true);
      setDragStart({ x: e.clientX - transform.offsetX, y: e.clientY - transform.offsetY });
      canvasRef.current!.style.cursor = 'grabbing';
    },
    [enableZoomPan, transform.offsetX, transform.offsetY]
  );

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      const rect = canvas.getBoundingClientRect();
      const x = (e.clientX - rect.left - transform.offsetX) / transform.scale;
      const y = (e.clientY - rect.top - transform.offsetY) / transform.scale;

      // Update mouse position for tooltip
      setMousePos({ x: e.clientX - rect.left, y: e.clientY - rect.top });

      if (isDragging) {
        const newOffsetX = e.clientX - dragStart.x;
        const newOffsetY = e.clientY - dragStart.y;

        setTransform((prev) => ({
          ...prev,
          offsetX: newOffsetX,
          offsetY: newOffsetY,
        }));
      } else {
        // Check if hovering over a region
        let foundRegion = null;

        if (detectionData && isTrafficStatistic(detectionData)) {
          // Handle both single region and multiple regions
          const regionsToCheck: TrafficRegion[] = [];
          
          if (detectionData.region_and_direction?.region) {
            regionsToCheck.push(detectionData.region_and_direction.region);
          }
          
          if (detectionData.region_and_direction?.regions) {
            regionsToCheck.push(...detectionData.region_and_direction.regions);
          }
          
          for (const region of regionsToCheck) {
            const points = region.polygon || region.points;
            if (points && isPointInPolygon({ x, y }, points)) {
              foundRegion = region.name;
              break;
            }
          }
        }

        setHoveredRegion(foundRegion);
      }
    },
    [isDragging, dragStart, transform, detectionData, isPointInPolygon]
  );

  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
    if (canvasRef.current) {
      canvasRef.current.style.cursor = enableZoomPan ? 'grab' : 'default';
    }
  }, [enableZoomPan]);

  const handleMouseLeave = useCallback(() => {
    setIsDragging(false);
    setHoveredRegion(null);
    if (canvasRef.current) {
      canvasRef.current.style.cursor = 'default';
    }
  }, []);

  // Handle click on detection
  const handleClick = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (!onDetectionClick || !detectionData || isDragging) return;

      const canvas = canvasRef.current;
      if (!canvas) return;

      const rect = canvas.getBoundingClientRect();
      const x = (e.clientX - rect.left - transform.offsetX) / transform.scale;
      const y = (e.clientY - rect.top - transform.offsetY) / transform.scale;

      // Check if click is on any detection
      for (const prediction of detectionData.predictions) {
        const [x1, y1, x2, y2] = prediction.rectangle;
        if (x >= x1 && x <= x2 && y >= y1 && y <= y2) {
          onDetectionClick(prediction);
          break;
        }
      }
    },
    [onDetectionClick, detectionData, isDragging, transform]
  );

  // Draw detection box
  const drawDetectionBox = useCallback(
    (ctx: CanvasRenderingContext2D, prediction: BasePrediction) => {
      const [x1, y1, x2, y2] = prediction.rectangle;
      const boxWidth = x2 - x1;
      const boxHeight = y2 - y1;

      // Draw bounding box - use color from labels map first, then fallback to prediction color
      const predictionColor = labelColorMap[prediction.name] || prediction.color || '#00FF00';
      ctx.strokeStyle = predictionColor;
      ctx.lineWidth = 2 / transform.scale; // Keep line width consistent
      ctx.strokeRect(x1, y1, boxWidth, boxHeight);

      // Draw simplified label outside the box
      const label = `${prediction.name} #${prediction.track_id}`;
      const confidence = `${Math.round(prediction.confidence * 100)}%`;
      const fontSize = 11 / transform.scale;
      ctx.font = `${fontSize}px system-ui, -apple-system, sans-serif`;

      // Measure text
      const labelMetrics = ctx.measureText(label);
      const confMetrics = ctx.measureText(confidence);
      const totalWidth = labelMetrics.width + confMetrics.width + 8 / transform.scale;
      const textHeight = 16 / transform.scale;
      const padding = 3 / transform.scale;

      // Position label above the box by default, or below if too close to top
      // Account for stroke width to align with the outer edge of the box
      const strokeOffset = 1 / transform.scale; // Half of the 2px stroke width
      const labelX = x1 - strokeOffset;
      const spaceAbove = y1;
      const labelY =
        spaceAbove < textHeight + 5
          ? y2 + strokeOffset // Place below if not enough space above (aligned with outer edge)
          : y1 - textHeight - strokeOffset; // Place above otherwise (aligned with outer edge)

      // Draw semi-transparent background with rounded corners effect
      const colorRgb = hexToRgb(predictionColor);
      ctx.fillStyle = `rgba(${colorRgb.r}, ${colorRgb.g}, ${colorRgb.b}, 0.85)`;

      // Draw rectangle without rounded corners on the side that touches the box
      const radius = 2 / transform.scale;
      ctx.beginPath();

      if (labelY < y1) {
        // Label is above box - no rounding on bottom edge
        ctx.moveTo(labelX, labelY + textHeight);
        ctx.lineTo(labelX, labelY + radius);
        ctx.quadraticCurveTo(labelX, labelY, labelX + radius, labelY);
        ctx.lineTo(labelX + totalWidth + padding * 2 - radius, labelY);
        ctx.quadraticCurveTo(
          labelX + totalWidth + padding * 2,
          labelY,
          labelX + totalWidth + padding * 2,
          labelY + radius
        );
        ctx.lineTo(labelX + totalWidth + padding * 2, labelY + textHeight);
      } else {
        // Label is below box - no rounding on top edge
        ctx.moveTo(labelX, labelY);
        ctx.lineTo(labelX + totalWidth + padding * 2, labelY);
        ctx.lineTo(labelX + totalWidth + padding * 2, labelY + textHeight - radius);
        ctx.quadraticCurveTo(
          labelX + totalWidth + padding * 2,
          labelY + textHeight,
          labelX + totalWidth + padding * 2 - radius,
          labelY + textHeight
        );
        ctx.lineTo(labelX + radius, labelY + textHeight);
        ctx.quadraticCurveTo(labelX, labelY + textHeight, labelX, labelY + textHeight - radius);
        ctx.lineTo(labelX, labelY);
      }

      ctx.closePath();
      ctx.fill();

      // Draw text in white
      ctx.fillStyle = 'white';
      ctx.fillText(label, labelX + padding, labelY + textHeight - padding - 1 / transform.scale);

      // Draw confidence with slight separation
      ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
      ctx.fillText(
        confidence,
        labelX + padding + labelMetrics.width + 6 / transform.scale,
        labelY + textHeight - padding - 1 / transform.scale
      );

      // Draw tracking points if available (priority: bottom_center > center > any_corner_point > legacy points)
      const trackingPoints =
        prediction.bottom_center ||
        prediction.center ||
        prediction.any_corner_point ||
        prediction.points;

      if (trackingPoints && Array.isArray(trackingPoints) && trackingPoints.length > 0) {
        // Determine point type for styling
        let pointColor = predictionColor;

        if (prediction.bottom_center) {
          pointColor = '#FF6B6B'; // Red for bottom center
        } else if (prediction.center) {
          pointColor = '#4ECDC4'; // Teal for center
        } else if (prediction.any_corner_point) {
          pointColor = '#FFE66D'; // Yellow for corner
        } else {
          pointColor = predictionColor; // Use the same color as the bounding box
        }

        trackingPoints.forEach((point) => {
          if (Array.isArray(point) && point.length >= 2) {
            const [px, py] = point;

            // Draw outer circle
            ctx.beginPath();
            ctx.arc(px, py, 6 / transform.scale, 0, 2 * Math.PI);
            ctx.fillStyle = pointColor;
            ctx.fill();
            ctx.strokeStyle = 'white';
            ctx.lineWidth = 2 / transform.scale;
            ctx.stroke();

            // Draw inner dot
            ctx.beginPath();
            ctx.arc(px, py, 2 / transform.scale, 0, 2 * Math.PI);
            ctx.fillStyle = 'white';
            ctx.fill();
          }
        });
      }
    },
    [transform.scale, labelColorMap]
  );

  // Draw region with optional direction labels
  const drawRegion = useCallback(
    (
      ctx: CanvasRenderingContext2D,
      points: number[][],
      color: string,
      fillOpacity: number = 0.1,
      directionLabels?: { left: string; right: string }
    ) => {
      if (!points || !Array.isArray(points) || points.length < 2) return;

      // Draw filled region with low opacity
      ctx.fillStyle =
        color +
        Math.round(fillOpacity * 255)
          .toString(16)
          .padStart(2, '0');
      ctx.beginPath();
      ctx.moveTo(points[0][0], points[0][1]);
      for (let i = 1; i < points.length; i++) {
        ctx.lineTo(points[i][0], points[i][1]);
      }
      ctx.closePath();
      ctx.fill();

      // Draw border
      ctx.strokeStyle = color;
      ctx.lineWidth = 2 / transform.scale;

      ctx.beginPath();
      ctx.moveTo(points[0][0], points[0][1]);
      for (let i = 1; i < points.length; i++) {
        ctx.lineTo(points[i][0], points[i][1]);
      }
      ctx.closePath();
      ctx.stroke();

      // Draw direction labels if provided (for train detection) - positioned outside region
      if (directionLabels && points.length >= 4) {
        ctx.save();

        // Calculate region bounds
        const xs = points.map((p) => p[0]);
        const ys = points.map((p) => p[1]);
        const minX = Math.min(...xs);
        const maxX = Math.max(...xs);
        const minY = Math.min(...ys);
        // const maxY = Math.max(...ys); // Currently not needed

        // Font settings for direction labels
        ctx.font = `bold ${14 / transform.scale}px system-ui, -apple-system, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        // Label dimensions - sized for "UPWARD"/"DOWNWARD" text
        const labelHeight = 28 / transform.scale;
        const labelWidth = 100 / transform.scale; // Increased for longer text
        const offset = 15 / transform.scale; // Distance outside the region

        // Position labels outside the region at top corners
        const topY = minY - offset - labelHeight / 2;

        // Left side label (positioned outside top-left)
        const leftText = directionLabels.left.toLowerCase().includes('up')
          ? t('trainPassageHistory.upward').toUpperCase()
          : t('trainPassageHistory.downward').toUpperCase();
        const leftX = minX + labelWidth / 2;

        // Very transparent background for left label
        ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
        ctx.beginPath();
        if (ctx.roundRect) {
          ctx.roundRect(
            leftX - labelWidth / 2,
            topY - labelHeight / 2,
            labelWidth,
            labelHeight,
            6 / transform.scale
          );
        } else {
          ctx.rect(leftX - labelWidth / 2, topY - labelHeight / 2, labelWidth, labelHeight);
        }
        ctx.fill();

        // Subtle border for left label
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
        ctx.lineWidth = 1 / transform.scale;
        ctx.stroke();

        // Text for left side - just the direction word
        ctx.fillStyle = 'white';
        ctx.textAlign = 'center';
        ctx.fillText(leftText, leftX, topY);

        // Right side label (positioned outside top-right)
        const rightText = directionLabels.right.toLowerCase().includes('up')
          ? t('trainPassageHistory.upward').toUpperCase()
          : t('trainPassageHistory.downward').toUpperCase();
        const rightX = maxX - labelWidth / 2;

        // Very transparent background for right label
        ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
        ctx.beginPath();
        if (ctx.roundRect) {
          ctx.roundRect(
            rightX - labelWidth / 2,
            topY - labelHeight / 2,
            labelWidth,
            labelHeight,
            6 / transform.scale
          );
        } else {
          ctx.rect(rightX - labelWidth / 2, topY - labelHeight / 2, labelWidth, labelHeight);
        }
        ctx.fill();

        // Subtle border for right label
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
        ctx.lineWidth = 1 / transform.scale;
        ctx.stroke();

        // Text for right side
        ctx.fillStyle = 'white';
        ctx.textAlign = 'center';
        ctx.fillText(rightText, rightX, topY);

        ctx.restore();
      }
    },
    [transform.scale]
  );

  // Main draw function
  const draw = useCallback(() => {
    if (!canvasRef.current) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Fill background
    ctx.fillStyle = '#1a1b1e';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Apply transform
    ctx.save();
    ctx.translate(transform.offsetX, transform.offsetY);
    ctx.scale(transform.scale, transform.scale);

    // Draw image if loaded
    if (imageLoaded && imageRef.current) {
      ctx.drawImage(imageRef.current, 0, 0);
    } else {
      // Draw placeholder
      ctx.fillStyle = '#2a2b2e';
      ctx.fillRect(0, 0, width, height);
    }

    // Draw regions only if we have detection data
    if (detectionData && isTrainDetection(detectionData)) {
      if (detectionData.region_and_direction?.region?.points) {
        const region = detectionData.region_and_direction.region;
        const directionLabels = detectionData.region_and_direction.direction;
        drawRegion(ctx, region.points, region.color, 0.1, directionLabels);
      }
    } else if (detectionData && isTrafficStatistic(detectionData)) {
      // Drawing traffic regions
      
      // Handle both single region and multiple regions
      const regionsToProcess: TrafficRegion[] = [];
      
      // Check for single region
      if (detectionData.region_and_direction?.region) {
        regionsToProcess.push(detectionData.region_and_direction.region);
      }
      
      // Check for multiple regions
      if (detectionData.region_and_direction?.regions) {
        regionsToProcess.push(...detectionData.region_and_direction.regions);
      }
      
      regionsToProcess.forEach((region: TrafficRegion) => {
        // Check for both 'polygon' and 'points' field names
        const points = region.polygon || region.points;
        // Process region points
        if (points && points.length > 2) {
          // Draw region without label
          drawRegion(ctx, points, region.color || '#00FF00', 0.15);
        }
      });
    }

    // Draw detections
    if (detectionData?.predictions && Array.isArray(detectionData.predictions)) {
      detectionData.predictions.forEach((prediction) => {
        drawDetectionBox(ctx, prediction);
      });
    }

    ctx.restore();
  }, [detectionData, transform, imageLoaded, drawDetectionBox, drawRegion]);

  // Draw overlay
  const drawOverlay = useCallback(() => {
    if (!overlayRef.current || !showOverlay) return;

    const canvas = overlayRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Background
    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.fillRect(0, 0, canvas.width, 30);

    // Stats text
    let statsText = '';

    if (detectionData) {
      if (isTrainDetection(detectionData)) {
        statsText = `Frame: ${detectionData.frame_index} | Processing: ${detectionData.timing.total_time_ms.toFixed(1)}ms `;
      } else if (isTrafficStatistic(detectionData)) {
        statsText = `Frame: ${detectionData.frame_index} | ${detectionData.timing.total_time_ms.toFixed(1)}ms`;
      }
    } else {
      statsText = 'Waiting for data...';
    }

    ctx.fillStyle = 'white';
    ctx.font = '14px monospace';
    ctx.fillText(statsText, 10, 20);

    // Zoom indicator
    if (transform.scale !== 1) {
      const zoomText = `${Math.round(transform.scale * 100)}%`;
      const zoomMetrics = ctx.measureText(zoomText);
      ctx.fillText(zoomText, canvas.width - zoomMetrics.width - 10, 20);
    }
  }, [detectionData, showOverlay, transform.scale]);

  // Update canvas when dependencies change
  useEffect(() => {
    draw();
    drawOverlay();
  }, [draw, drawOverlay]);

  // Set up wheel event listener
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !enableZoomPan) return;

    canvas.addEventListener('wheel', handleWheel, { passive: false });
    return () => canvas.removeEventListener('wheel', handleWheel);
  }, [handleWheel, enableZoomPan]);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      // Clean up all cached images
      imageCache.forEach((_img, url) => {
        try {
          // Don't set src to empty string as it can cause errors
          // Just revoke blob URLs
          if (url && url.startsWith('blob:')) {
            URL.revokeObjectURL(url);
          }
        } catch {
          // Ignore errors during cleanup
        }
      });
      imageCache.clear();

      // Clean up current image ref
      if (imageRef.current) {
        imageRef.current = null;
      }

      // Clean up current frame URL
      if (frameImageUrl && frameImageUrl.startsWith('blob:')) {
        try {
          URL.revokeObjectURL(frameImageUrl);
        } catch {
          // Ignore errors during cleanup
        }
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Empty deps - only run on unmount

  return (
    <Box style={{ backgroundColor: '#1a1b1e', height, position: 'relative', width }}>
      {/* Hover tooltip */}
      {hoveredRegion && (
        <div
          style={{
            backgroundColor: 'rgba(0, 0, 0, 0.8)',
            borderRadius: '4px',
            color: 'white',
            fontSize: '14px',
            fontWeight: 'bold',
            left: mousePos.x,
            padding: '4px 8px',
            pointerEvents: 'none',
            position: 'absolute',
            top: mousePos.y + 20,
            whiteSpace: 'nowrap',
            zIndex: 10,
          }}
        >
          {hoveredRegion}
        </div>
      )}

      {/* Main canvas */}
      <canvas
        ref={canvasRef}
        width={width}
        height={height}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseLeave}
        onClick={handleClick}
        style={{
          cursor: getCursorStyle(enableZoomPan, isDragging),
          height: '100%',
          left: 0,
          position: 'absolute',
          top: 0,
          width: '100%',
        }}
      />

      {/* Overlay canvas */}
      {showOverlay && (
        <canvas
          ref={overlayRef}
          width={width}
          height={30}
          style={{
            bottom: 0,
            height: 30,
            left: 0,
            pointerEvents: 'none',
            position: 'absolute',
            width: '100%',
          }}
        />
      )}

      {/* Zoom controls */}
      {enableZoomPan && (
        <Group
          style={{
            gap: 8,
            position: 'absolute',
            right: 10,
            top: 10,
          }}
        >
          <ActionIcon variant="filled" size="sm" onClick={zoomIn} title="Zoom In">
            <Icons.ZoomIn size={16} />
          </ActionIcon>
          <ActionIcon variant="filled" size="sm" onClick={zoomOut} title="Zoom Out">
            <Icons.ZoomOut size={16} />
          </ActionIcon>
          <ActionIcon variant="filled" size="sm" onClick={resetTransform} title="Reset View">
            <Icons.Maximize size={16} />
          </ActionIcon>
        </Group>
      )}
    </Box>
  );
};
