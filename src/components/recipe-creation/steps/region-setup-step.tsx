import {
  ActionIcon,
  Badge,
  Box,
  Button,
  Card,
  Center,
  Divider,
  Flex,
  Group,
  Modal,
  Paper,
  ScrollArea,
  SegmentedControl,
  Select,
  Stack,
  Tabs,
  Text,
  TextInput,
  Title,
  Tooltip,
  useComputedColorScheme,
  useMantineTheme,
} from '@mantine/core';
import type { Stage as KonvaStage } from 'konva/lib/Stage';
import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Circle,
  Image as KonvaImage,
  Text as KonvaText,
  Layer,
  Line,
  Rect,
  Stage,
} from 'react-konva';
import { v4 as uuidv4 } from 'uuid';

import { useAuthenticatedImage } from '../../../hooks/use-authenticated-image';
import { useRecipeStore } from '../../../lib/store/recipe-store';
import type { FrameData, Region, RegionConnection, RegionPoint } from '../../../types/recipe';
import { Icons } from '../../icons';

export function RegionSetupStep() {
  const { t } = useTranslation(['recipes', 'common']);
  const {
    formValues,
    addRegion,
    updateRegion,
    deleteRegion,
    updateConnections,
    setROI,
    setTrainDirections,
    setDetectionPoint,
  } = useRecipeStore();
  const theme = useMantineTheme();
  const computedColorScheme = useComputedColorScheme();
  const isDark = computedColorScheme === 'dark';

  // Use the same dimensions as task-type-with-video-step
  const STAGE_WIDTH = 600;
  const STAGE_HEIGHT = 400;

  const [videoSize] = useState({ height: STAGE_HEIGHT, width: STAGE_WIDTH });

  // All tasks now use polygon drawing mode
  const isTrainDetection = formValues.taskType?.startsWith('trainDetection');

  // State management
  const [, setSelectedRegion] = useState<Region | null>(null);
  const [regionName, setRegionName] = useState('');
  const [editingRegion, setEditingRegion] = useState<string | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [currentPoints, setCurrentPoints] = useState<RegionPoint[]>([]);
  const [connections, setConnections] = useState<RegionConnection[]>([]);
  const [hoveredConnection, setHoveredConnection] = useState<string | null>(null);
  const [hoveredRegion, setHoveredRegion] = useState<string | null>(null);
  const [sourceRegionId, setSourceRegionId] = useState<string | null>(null);
  const [destinationRegionId, setDestinationRegionId] = useState<string | null>(null);
  const [showNameError, setShowNameError] = useState(false);
  const [connectionError, setConnectionError] = useState<string | null>(null);

  // Drawing state variables

  // UI state
  const [activeTab, setActiveTab] = useState<string>('regions');

  // Set default tab based on task type
  useEffect(() => {
    if (isTrainDetection) {
      setActiveTab('detection-area');
    } else {
      setActiveTab('regions');
    }
  }, [isTrainDetection]);

  // Mouse position for hover label
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [showHoverLabel, setShowHoverLabel] = useState(false);
  const [hoverLabelText, setHoverLabelText] = useState('');

  // Edit mode states
  const [isEditMode, setIsEditMode] = useState(false);
  const [editablePoints, setEditablePoints] = useState<RegionPoint[]>([]);
  const [, setSelectedPointIndex] = useState<number | null>(null);

  // Region dragging states
  const [isDraggingRegion, setIsDraggingRegion] = useState(false);
  const [dragStartPos, setDragStartPos] = useState({ x: 0, y: 0 });
  const [originalPoints, setOriginalPoints] = useState<RegionPoint[]>([]);

  // Modal states
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [regionToDelete, setRegionToDelete] = useState<{
    id: string;
    name: string;
    connections: RegionConnection[];
  } | null>(null);

  const stageRef = useRef<KonvaStage>(null);

  // Constants for consistent sizing
  const POINT_RADIUS = 5;
  const POINT_HOVER_RADIUS = 7;
  const STROKE_WIDTH = 2;
  const STROKE_WIDTH_HOVER = 3;

  // Canvas size is fixed, no need to update on viewport changes

  // Initialize connections and roadType from formValues on mount
  useEffect(() => {
    if (formValues.connections) {
      setConnections(formValues.connections);
    }
  }, [formValues.connections]); // Include formValues.connections in dependencies

  // Define 20 distinct colors for regions
  const REGION_PALETTE = [
    theme.colors.blue[5],
    theme.colors.red[5],
    theme.colors.green[5],
    theme.colors.yellow[7],
    theme.colors.indigo[5],
    theme.colors.teal[5],
    theme.colors.orange[5],
    theme.colors.cyan[6],
    theme.colors.pink[5],
    theme.colors.lime[6],
    theme.colors.violet[5],
    theme.colors.grape[5],
    theme.colors.blue[7],
    theme.colors.red[7],
    theme.colors.green[7],
    theme.colors.indigo[7],
    theme.colors.teal[7],
    theme.colors.orange[7],
    theme.colors.pink[7],
    theme.colors.violet[7],
  ];

  const getRegionColor = (regionId: string) => {
    const regionIndex = regions.findIndex((r) => r.id === regionId);
    if (regionIndex === -1) {
      return REGION_PALETTE[regions.length % REGION_PALETTE.length];
    }
    return REGION_PALETTE[regionIndex % REGION_PALETTE.length];
  };

  // Get extracted frame data if available
  const capturedFrame: FrameData | null = formValues.extractedFrame
    ? JSON.parse(formValues.extractedFrame)
    : null;

  // Load the captured frame image - handle both data URLs and regular paths
  const imageUrl = capturedFrame?.imageDataUrl || '';
  const [frameImage] = useAuthenticatedImage(imageUrl);

  const regions = formValues.regions || [];

  // Event handlers

  const handleStageMouseMove = () => {
    const stage = stageRef.current;
    if (!stage) return;

    const pointer = stage.getPointerPosition();
    if (pointer) {
      setMousePos({ x: pointer.x, y: pointer.y });
    }

    if (isDraggingRegion) {
      handleStageMouseMoveForDrag();
    }
  };

  const handleStageClick = () => {
    if (isDraggingRegion) return;
    if (isEditMode) return;
    if (!isDrawing) return;

    const stage = stageRef.current;
    if (!stage) return;
    const point = stage.getPointerPosition();

    if (point) {
      // Polygon mode for all task types
      // Ensure point is within stage bounds
      const constrainedPoint = {
        x: Math.max(0, Math.min(STAGE_WIDTH, point.x)),
        y: Math.max(0, Math.min(STAGE_HEIGHT, point.y)),
      };
      setCurrentPoints([...currentPoints, constrainedPoint]);
    }
  };

  const handleAddRegion = () => {
    const isTrainDetection = formValues.taskType?.startsWith('trainDetection');

    // For train detection with existing region, set up for editing
    if (isTrainDetection && regions.length > 0) {
      const existingRegion = regions[0];
      setEditingRegion(existingRegion.id);
      setEditablePoints([...existingRegion.points]);
      setIsEditMode(true);
      setIsDrawing(false);
      setCurrentPoints([]);
      setRegionName(existingRegion.name);
    } else {
      // New region
      setSelectedRegion(null);
      setIsDrawing(true);
      setCurrentPoints([]);
      setIsEditMode(false);
      setShowNameError(false);
      if (!isTrainDetection) {
        setRegionName('');
      }
    }
  };

  const handleSaveRegion = () => {
    // Check if it's train detection task
    const isTrainDetection = formValues.taskType?.startsWith('trainDetection');

    // Require at least 3 points for polygon
    if (currentPoints.length < 3) {
      return;
    }

    // For train detection, use a default name
    const trimmedName = isTrainDetection ? 'Detection Area' : regionName.trim();

    if (!isTrainDetection && !trimmedName) {
      setShowNameError(true);
      return;
    }

    // For train detection, calculate ROI bounds from polygon only if we have exactly 4 points forming a rectangle
    if (isTrainDetection && currentPoints.length === 4) {
      // Check if it's a rectangle by checking if we have 2 unique x values and 2 unique y values
      const xValues = [...new Set(currentPoints.map((p) => Math.round(p.x)))];
      const yValues = [...new Set(currentPoints.map((p) => Math.round(p.y)))];

      if (xValues.length === 2 && yValues.length === 2) {
        // It's a rectangle, so we can set ROI
        const x1 = Math.min(...xValues);
        const y1 = Math.min(...yValues);
        const x2 = Math.max(...xValues);
        const y2 = Math.max(...yValues);
        setROI({ x1, x2, y1, y2 });
      } else {
        // It's a polygon, calculate bounding box for ROI
        const x1 = Math.min(...currentPoints.map((p) => p.x));
        const y1 = Math.min(...currentPoints.map((p) => p.y));
        const x2 = Math.max(...currentPoints.map((p) => p.x));
        const y2 = Math.max(...currentPoints.map((p) => p.y));
        setROI({ x1, x2, y1, y2 });
      }
    }

    if (editingRegion) {
      // Update existing region
      const updatedRegion: Region = {
        id: editingRegion,
        name: trimmedName,
        points: currentPoints,
        roadType: isTrainDetection ? 'straight' : undefined,
        type: isTrainDetection ? 'countLine' : 'areaOfInterest',
      };
      updateRegion(updatedRegion);
    } else {
      // For train detection, only allow one region
      if (isTrainDetection && regions.length > 0) {
        // Clear existing regions first
        regions.forEach((r) => deleteRegion(r.id));
      }

      const newRegion: Region = {
        id: uuidv4(),
        name: trimmedName,
        points: currentPoints,
        roadType: isTrainDetection ? 'straight' : undefined,
        type: isTrainDetection ? 'countLine' : 'areaOfInterest',
      };
      addRegion(newRegion);
    }

    setIsDrawing(false);
    setCurrentPoints([]);
    setRegionName('');
    setEditingRegion(null);
    setSelectedRegion(null);
    setShowNameError(false);
  };

  const handleEditRegion = (region: Region) => {
    setIsDrawing(false);
    setCurrentPoints([]);
    setSelectedPointIndex(null);
    setIsDraggingRegion(false);

    setIsEditMode(true);
    setEditingRegion(region.id);
    setSelectedRegion(region);
    setRegionName(region.name);
    setEditablePoints([...region.points]);
    setShowNameError(false);
  };

  const handleSaveEdit = () => {
    if (editingRegion && editablePoints.length >= 3) {
      // Validate region name
      const trimmedName = regionName.trim();
      if (!trimmedName) {
        setShowNameError(true);
        return;
      }

      // Check for duplicate names
      const isDuplicate = regions.some(
        (r) => r.name.toLowerCase() === trimmedName.toLowerCase() && r.id !== editingRegion
      );
      if (isDuplicate) {
        setShowNameError(true);
        return;
      }

      const updatedRegion: Region = {
        id: editingRegion,
        name: trimmedName,
        points: editablePoints,
        roadType: 'straight',
        type: 'countLine',
      };
      updateRegion(updatedRegion);

      setIsEditMode(false);
      setEditingRegion(null);
      setSelectedRegion(null);
      setEditablePoints([]);
      setRegionName('');
      setIsDraggingRegion(false);
      setDragStartPos({ x: 0, y: 0 });
      setOriginalPoints([]);
      setShowNameError(false);
    }
  };

  const handleCancelEdit = () => {
    setIsEditMode(false);
    setEditingRegion(null);
    setSelectedRegion(null);
    setEditablePoints([]);
    setIsDrawing(false);
    setCurrentPoints([]);
    setRegionName('');
    setIsDraggingRegion(false);
    setDragStartPos({ x: 0, y: 0 });
    setOriginalPoints([]);
    setShowNameError(false);
  };

  const handleDeleteRegion = (regionId: string) => {
    const regionConnections = connections.filter(
      (conn) => conn.sourceId === regionId || conn.destinationId === regionId
    );

    if (regionConnections.length > 0) {
      const regionName = regions.find((r) => r.id === regionId)?.name || 'Unknown Region';
      setRegionToDelete({
        connections: regionConnections,
        id: regionId,
        name: regionName,
      });
      setShowDeleteModal(true);
    } else {
      performRegionDeletion(regionId);
    }
  };

  const performRegionDeletion = (regionId: string) => {
    deleteRegion(regionId);
    // Connections are now handled in the store when deleting a region
    if (editingRegion === regionId) {
      handleCancelEdit();
    }
  };

  const handlePointDrag = (pointIndex: number, newPos: { x: number; y: number }) => {
    const newPoints = [...editablePoints];
    newPoints[pointIndex] = newPos;
    setEditablePoints(newPoints);
  };

  const handleRegionMouseDown = () => {
    const stage = stageRef.current;
    if (!stage) return;

    const pointer = stage.getPointerPosition();
    if (!pointer) return;

    setIsDraggingRegion(true);
    setDragStartPos({ x: pointer.x, y: pointer.y });
    setOriginalPoints([...editablePoints]);

    stage.container().style.cursor = 'grabbing';
  };

  const handleStageMouseMoveForDrag = () => {
    if (!isDraggingRegion) return;

    const stage = stageRef.current;
    if (!stage) return;

    const pointer = stage.getPointerPosition();
    if (!pointer) return;

    const deltaX = pointer.x - dragStartPos.x;
    const deltaY = pointer.y - dragStartPos.y;

    const newPoints = originalPoints.map((point) => ({
      x: point.x + deltaX,
      y: point.y + deltaY,
    }));

    setEditablePoints(newPoints);
  };

  const handleStageMouseUp = () => {
    if (isDraggingRegion) {
      setIsDraggingRegion(false);
      setDragStartPos({ x: 0, y: 0 });
      setOriginalPoints([]);

      const stage = stageRef.current;
      if (stage) {
        stage.container().style.cursor = 'default';
      }
    }
  };

  const handleRegionHover = (region: Region, isEntering: boolean) => {
    if (isEntering) {
      setHoveredRegion(region.id);
      setHoverLabelText(region.name);
      setShowHoverLabel(true);
    } else {
      setHoveredRegion(null);
      setShowHoverLabel(false);
      setHoverLabelText('');
    }
  };

  const handleSaveDirection = () => {
    if (sourceRegionId && destinationRegionId && sourceRegionId !== destinationRegionId) {
      const alreadyExists = connections.some(
        (c) => c.sourceId === sourceRegionId && c.destinationId === destinationRegionId
      );

      if (alreadyExists) {
        setConnectionError('This connection already exists');
        return;
      }

      const newConnections = [
        ...connections,
        {
          destinationId: destinationRegionId,
          id: uuidv4(),
          sourceId: sourceRegionId,
        },
      ];
      setConnections(newConnections);
      updateConnections(newConnections);
      setSourceRegionId(null);
      setDestinationRegionId(null);
      setConnectionError(null);
    }
  };

  return (
    <Paper
      withBorder
      p="md"
      radius="md"
      style={{ display: 'flex', flexDirection: 'column', height: '100%' }}
    >
      {/* Compact Header */}
      <Box pb="sm" style={{ flexShrink: 0 }}>
        <Group justify="space-between" align="center">
          <Group gap="sm">
            <Icons.Polygon size={20} color={theme.colors[theme.primaryColor][6]} />
            <Title order={4}>{t('recipes:creation.regionSetup.title')}</Title>
            <Badge
              size="sm"
              variant={isDark ? 'filled' : 'light'}
              color={isTrainDetection ? (formValues.roi ? 'green' : 'red') : 'blue'}
            >
              {isTrainDetection
                ? formValues.roi
                  ? t('recipes:region.roiConfigured', '1 ROI configured')
                  : t('recipes:region.noROI', 'No ROI defined')
                : t('recipes:region.summary', '{{regions}} regions • {{connections}} connections', {
                    connections: connections.length,
                    regions: regions.length,
                  })}
            </Badge>
          </Group>
        </Group>
      </Box>

      {/* Main Content - Side by side layout */}
      <Flex gap="md" style={{ flex: 1, overflow: 'hidden' }}>
        {/* Left Panel - Canvas */}
        <Box style={{ display: 'flex', flex: 1, minWidth: 0 }}>
          <Card
            withBorder
            p="sm"
            radius="md"
            style={{
              backgroundColor: isDark
                ? theme.colors.dark?.[7] || theme.colors.gray[8]
                : theme.white,
              display: 'flex',
              flexDirection: 'column',
              height: 524,
              width: '100%',
            }}
          >
            <Stack gap="sm" style={{ flex: 1 }}>
              {/* Canvas Header */}
              <Group justify="space-between" align="center">
                {/* Instructions on the left */}
                {isDrawing && !isEditMode && (
                  <Group gap="xs">
                    <Icons.InfoCircle
                      size={14}
                      color={theme.colors[theme.primaryColor][6]}
                      style={{ opacity: 0.7 }}
                    />
                    <Text
                      size="xs"
                      c={isDark ? 'gray.5' : 'gray.6'}
                      style={{ fontStyle: 'italic' }}
                    >
                      {t('recipes:region.instructionPolygon', 'Click to add points (min 3)')}
                    </Text>
                  </Group>
                )}
                {isEditMode && (
                  <Group gap="xs">
                    <Icons.InfoCircle
                      size={14}
                      color={theme.colors[theme.primaryColor][6]}
                      style={{ opacity: 0.7 }}
                    />
                    <Text
                      size="xs"
                      c={isDark ? 'gray.5' : 'gray.6'}
                      style={{ fontStyle: 'italic' }}
                    >
                      {t(
                        'recipes:region.instructionEdit',
                        'Drag region to move, drag points to adjust'
                      )}
                    </Text>
                  </Group>
                )}
                {!isDrawing && !isEditMode && (
                  <Group gap="xs" align="center">
                    <Icons.Camera size={14} color={theme.colors.gray[6]} />
                    <Text size="xs" c="dimmed">
                      {t('recipes:region.frameSize', 'Frame: {{width}} × {{height}} px', {
                        height: videoSize.height,
                        width: videoSize.width,
                      })}
                    </Text>
                  </Group>
                )}

                {/* Buttons on the right */}
                <Group gap="xs">
                  {!isDrawing && !isEditMode && (
                    <Button
                      leftSection={
                        isTrainDetection && (regions.length > 0 || formValues.roi) ? (
                          <Icons.Edit size={14} />
                        ) : (
                          <Icons.Plus size={14} />
                        )
                      }
                      onClick={handleAddRegion}
                      size="xs"
                      variant="light"
                    >
                      {isTrainDetection && (regions.length > 0 || formValues.roi)
                        ? t('recipes:region.updateRegion', 'Update Region')
                        : t('recipes:region.addRegion', 'Add Region')}
                    </Button>
                  )}
                  {isDrawing && !isEditMode && (
                    <>
                      <Button
                        variant="light"
                        color="red"
                        onClick={handleCancelEdit}
                        size="xs"
                        leftSection={<Icons.X size={14} />}
                      >
                        {t('recipes:region.cancel')}
                      </Button>
                      <Button
                        variant="light"
                        disabled={currentPoints.length < 3}
                        onClick={handleSaveRegion}
                        size="xs"
                        leftSection={<Icons.Check size={14} />}
                      >
                        {t('recipes:region.save')}
                      </Button>
                    </>
                  )}
                  {isEditMode && (
                    <>
                      <Button
                        variant="subtle"
                        color="red"
                        onClick={handleCancelEdit}
                        size="sm"
                        leftSection={<Icons.X size={14} />}
                      >
                        {t('recipes:region.cancel')}
                      </Button>
                      <Button
                        onClick={handleSaveEdit}
                        size="sm"
                        variant="light"
                        leftSection={<Icons.Check size={14} />}
                      >
                        {t('recipes:region.saveChanges')}
                      </Button>
                    </>
                  )}
                </Group>
              </Group>

              {/* Canvas */}
              <Box
                style={{
                  alignItems: 'center',
                  backgroundColor: isDark ? theme.colors.gray[9] : theme.colors.gray[1],
                  borderRadius: theme.radius.md,
                  display: 'flex',
                  height: STAGE_HEIGHT,
                  justifyContent: 'center',
                  overflow: 'hidden',
                  position: 'relative',
                }}
              >
                <Stage
                  ref={stageRef}
                  width={videoSize.width}
                  height={videoSize.height}
                  onClick={handleStageClick}
                  onMouseMove={handleStageMouseMove}
                  onMouseUp={handleStageMouseUp}
                  style={{
                    backgroundColor: isDark
                      ? theme.colors.dark?.[8] || theme.colors.gray[9]
                      : theme.white,
                    borderRadius: theme.radius.md,
                  }}
                  listening={true}
                >
                  <Layer>
                    {frameImage ? (
                      <KonvaImage
                        image={frameImage}
                        width={STAGE_WIDTH}
                        height={STAGE_HEIGHT}
                        x={0}
                        y={0}
                      />
                    ) : (
                      <Rect
                        width={videoSize.width}
                        height={videoSize.height}
                        fill={isDark ? theme.colors.dark?.[7] || theme.colors.gray[8] : theme.white}
                      />
                    )}

                    {/* Draw connections first (below regions) */}
                    {connections.map((conn) => {
                      const sourceRegion = regions.find((r) => r.id === conn.sourceId);
                      const destRegion = regions.find((r) => r.id === conn.destinationId);

                      if (!sourceRegion || !destRegion) return null;

                      // Calculate center points of regions
                      const sourceCenter = {
                        x:
                          sourceRegion.points.reduce((sum, p) => sum + p.x, 0) /
                          sourceRegion.points.length,
                        y:
                          sourceRegion.points.reduce((sum, p) => sum + p.y, 0) /
                          sourceRegion.points.length,
                      };
                      const destCenter = {
                        x:
                          destRegion.points.reduce((sum, p) => sum + p.x, 0) /
                          destRegion.points.length,
                        y:
                          destRegion.points.reduce((sum, p) => sum + p.y, 0) /
                          destRegion.points.length,
                      };

                      // Calculate arrow angle
                      const angle = Math.atan2(
                        destCenter.y - sourceCenter.y,
                        destCenter.x - sourceCenter.x
                      );
                      const arrowLength = 15;
                      const arrowAngle = Math.PI / 6;

                      const isHovered = hoveredConnection === conn.id;

                      return (
                        <React.Fragment key={conn.id}>
                          {/* Connection line */}
                          <Line
                            points={[sourceCenter.x, sourceCenter.y, destCenter.x, destCenter.y]}
                            stroke={isHovered ? theme.colors.green[5] : theme.colors.green[7]}
                            strokeWidth={isHovered ? 3 : 2}
                            opacity={0.6}
                            dash={[10, 5]}
                          />
                          {/* Arrowhead */}
                          <Line
                            points={[
                              destCenter.x - arrowLength * Math.cos(angle - arrowAngle),
                              destCenter.y - arrowLength * Math.sin(angle - arrowAngle),
                              destCenter.x,
                              destCenter.y,
                              destCenter.x - arrowLength * Math.cos(angle + arrowAngle),
                              destCenter.y - arrowLength * Math.sin(angle + arrowAngle),
                            ]}
                            stroke={isHovered ? theme.colors.green[5] : theme.colors.green[7]}
                            strokeWidth={isHovered ? 3 : 2}
                            lineCap="round"
                            lineJoin="round"
                            opacity={0.6}
                          />
                        </React.Fragment>
                      );
                    })}

                    {/* Draw existing regions */}
                    {regions.map((region) => {
                      const isHighlighted = hoveredRegion === region.id;
                      const regionColor = getRegionColor(region.id);
                      const isBeingEdited = editingRegion === region.id && isEditMode;

                      // Ensure all points are within canvas bounds
                      const constrainedPoints = region.points.map((p) => ({
                        x: Math.max(0, Math.min(STAGE_WIDTH, p.x)),
                        y: Math.max(0, Math.min(STAGE_HEIGHT, p.y)),
                      }));

                      return (
                        <React.Fragment key={region.id}>
                          <Line
                            points={constrainedPoints.flatMap((p) => [p.x, p.y])}
                            closed={true}
                            fill={regionColor + (isHighlighted ? '30' : '20')}
                            stroke={regionColor}
                            strokeWidth={isHighlighted ? STROKE_WIDTH_HOVER : STROKE_WIDTH}
                            onMouseEnter={() => handleRegionHover(region, true)}
                            onMouseLeave={() => handleRegionHover(region, false)}
                            visible={!isBeingEdited}
                          />
                          {/* Draw points for saved regions - THIS WAS MISSING */}
                          {!isBeingEdited &&
                            constrainedPoints.map((point, i) => (
                              <Circle
                                key={`${region.id}-point-${i}`}
                                x={point.x}
                                y={point.y}
                                radius={POINT_RADIUS}
                                fill={isDark ? theme.colors.gray[4] : 'white'}
                                stroke={regionColor}
                                strokeWidth={2}
                                visible={!isBeingEdited}
                              />
                            ))}
                        </React.Fragment>
                      );
                    })}

                    {/* Draw editable region in edit mode */}
                    {isEditMode && editingRegion && (
                      <>
                        <Line
                          points={editablePoints.flatMap((p) => [p.x, p.y])}
                          closed={true}
                          fill={getRegionColor(editingRegion) + '30'}
                          stroke={getRegionColor(editingRegion)}
                          strokeWidth={STROKE_WIDTH}
                          strokeDasharray={[5, 5]}
                          onMouseDown={handleRegionMouseDown}
                          onMouseEnter={(e) => {
                            const stage = e.target.getStage();
                            if (stage && !isDraggingRegion) {
                              stage.container().style.cursor = 'grab';
                            }
                          }}
                          onMouseLeave={(e) => {
                            const stage = e.target.getStage();
                            if (stage && !isDraggingRegion) {
                              stage.container().style.cursor = 'default';
                            }
                          }}
                        />
                        {/* Editable points */}
                        {editablePoints.map((point, i) => (
                          <Circle
                            key={`edit-point-${i}`}
                            x={point.x}
                            y={point.y}
                            radius={POINT_HOVER_RADIUS}
                            fill={isDark ? theme.colors.gray[4] : 'white'}
                            stroke={getRegionColor(editingRegion)}
                            strokeWidth={2}
                            draggable
                            onDragMove={(e) => {
                              handlePointDrag(i, {
                                x: e.target.x(),
                                y: e.target.y(),
                              });
                            }}
                            onMouseEnter={(e) => {
                              const stage = e.target.getStage();
                              if (stage) {
                                stage.container().style.cursor = 'crosshair';
                              }
                            }}
                            onMouseLeave={(e) => {
                              const stage = e.target.getStage();
                              if (stage) {
                                stage.container().style.cursor = 'default';
                              }
                            }}
                          />
                        ))}
                      </>
                    )}

                    {/* Draw current region being created */}
                    {currentPoints.length > 0 && !isEditMode && (
                      <>
                        <Line
                          points={currentPoints.flatMap((p) => [p.x, p.y])}
                          closed={currentPoints.length > 2}
                          fill={getRegionColor('new-region') + '25'}
                          stroke={getRegionColor('new-region')}
                          strokeWidth={STROKE_WIDTH}
                          strokeDasharray={[8, 4]}
                        />
                        {/* Draw points for current region - show for all tasks */}
                        {currentPoints.map((point, i) => (
                          <Circle
                            key={i}
                            x={point.x}
                            y={point.y}
                            radius={POINT_RADIUS}
                            fill={isDark ? theme.colors.gray[4] : 'white'}
                            stroke={getRegionColor('new-region')}
                            strokeWidth={2}
                          />
                        ))}
                      </>
                    )}

                    {/* Draw preview point when drawing */}
                    {isDrawing && !isEditMode && mousePos.x > 0 && mousePos.y > 0 && (
                      <Circle
                        x={mousePos.x}
                        y={mousePos.y}
                        radius={POINT_RADIUS}
                        fill={isDark ? theme.colors.gray[4] : 'white'}
                        stroke={getRegionColor('new-region')}
                        strokeWidth={2}
                        opacity={0.6}
                        listening={false}
                      />
                    )}

                    {/* Train direction labels for train detection */}
                    {isTrainDetection &&
                      !isDrawing &&
                      !isEditMode &&
                      regions.length > 0 &&
                      formValues.roi && (
                        <>
                          {/* Train direction labels with smart positioning */}
                          {(() => {
                            const roiX1 = formValues.roi
                              ? formValues.roi.x1
                              : Math.min(regions[0].points[0].x, regions[0].points[2].x);
                            const roiY1 = formValues.roi
                              ? formValues.roi.y1
                              : Math.min(regions[0].points[0].y, regions[0].points[2].y);
                            const roiX2 = formValues.roi
                              ? formValues.roi.x2
                              : Math.max(regions[0].points[0].x, regions[0].points[2].x);
                            const roiY2 = formValues.roi
                              ? formValues.roi.y2
                              : Math.max(regions[0].points[0].y, regions[0].points[2].y);
                            const roiCenterY = roiY1 + Math.abs(roiY2 - roiY1) / 2;
                            const roiWidth = Math.abs(roiX2 - roiX1);
                            const roiHeight = Math.abs(roiY2 - roiY1);

                            // Determine positioning strategy based on ROI size and position
                            const isROIFullWidth = roiWidth > STAGE_WIDTH * 0.8;
                            const isROIFullHeight = roiHeight > STAGE_HEIGHT * 0.8;
                            const hasLeftSpace = roiX1 > 90;
                            const hasRightSpace = roiX2 < STAGE_WIDTH - 90;

                            let leftLabelX, rightLabelX, labelY;

                            if (isROIFullWidth || (!hasLeftSpace && !hasRightSpace)) {
                              // Place labels inside ROI when it's too wide or no space outside
                              leftLabelX = roiX1 + 10;
                              rightLabelX = roiX2 - 90;
                              labelY = isROIFullHeight ? roiY1 + 10 : roiCenterY - 14;
                            } else {
                              // Place labels outside ROI when there's space
                              leftLabelX = hasLeftSpace ? roiX1 - 90 : roiX1 + 10;
                              rightLabelX = hasRightSpace ? roiX2 + 10 : roiX2 - 90;
                              labelY = roiCenterY - 14;
                            }

                            return (
                              <>
                                {/* Left label background */}
                                <Rect
                                  x={leftLabelX}
                                  y={labelY}
                                  width={80}
                                  height={28}
                                  fill={theme.colors.blue[7] + 'F0'}
                                  stroke={theme.colors.blue[4]}
                                  strokeWidth={2}
                                  cornerRadius={6}
                                />
                                {/* Left label text */}
                                <KonvaText
                                  x={leftLabelX}
                                  y={labelY + 7}
                                  text={
                                    (formValues.trainDirections?.upperbound || 'upward') ===
                                    'upward'
                                      ? t('recipes:region.upward', '上行')
                                      : t('recipes:region.downward', '下行')
                                  }
                                  fontSize={14}
                                  fontFamily="Arial"
                                  fill="white"
                                  fontStyle="bold"
                                  align="center"
                                  width={80}
                                  wrap="none"
                                />

                                {/* Right label background */}
                                <Rect
                                  x={rightLabelX}
                                  y={labelY}
                                  width={80}
                                  height={28}
                                  fill={theme.colors.green[7] + 'F0'}
                                  stroke={theme.colors.green[4]}
                                  strokeWidth={2}
                                  cornerRadius={6}
                                />
                                {/* Right label text */}
                                <KonvaText
                                  x={rightLabelX}
                                  y={labelY + 7}
                                  text={
                                    (formValues.trainDirections?.lowerbound || 'downward') ===
                                    'upward'
                                      ? t('recipes:region.upward', '上行')
                                      : t('recipes:region.downward', '下行')
                                  }
                                  fontSize={14}
                                  fontFamily="Arial"
                                  fill="white"
                                  fontStyle="bold"
                                  align="center"
                                  width={80}
                                  wrap="none"
                                />
                              </>
                            );
                          })()}
                        </>
                      )}
                  </Layer>
                </Stage>

                {/* Hover label */}
                {showHoverLabel && (
                  <Box
                    style={{
                      backgroundColor: isDark
                        ? theme.colors.gray[9] + 'cc'
                        : theme.colors.gray[7] + 'cc',
                      borderRadius: theme.radius.md,
                      color: 'white',
                      fontSize: '12px',
                      fontWeight: 500,
                      left: mousePos.x + 10,
                      padding: '4px 8px',
                      pointerEvents: 'none',
                      position: 'absolute',
                      top: mousePos.y - 10,
                      whiteSpace: 'nowrap',
                      zIndex: 1000,
                    }}
                  >
                    {hoverLabelText}
                  </Box>
                )}
              </Box>
            </Stack>
          </Card>
        </Box>

        {/* Right Panel */}
        <Box
          style={{
            display: 'flex',
            flexDirection: 'column',
            flexShrink: 0,
            height: 524,
            overflow: 'hidden',
            width: '450px',
          }}
        >
          {/* Region Name Input - Shows when drawing/editing (not for rectangle mode) */}
          {(isDrawing || isEditMode) && !isTrainDetection && (
            <Card
              withBorder
              p="sm"
              radius="md"
              mb="sm"
              style={{
                backgroundColor: isDark
                  ? theme.colors.dark?.[7] || theme.colors.gray[8]
                  : theme.white,
                flexShrink: 0,
              }}
            >
              <Stack gap="sm">
                <TextInput
                  label={t('recipes:region.regionName')}
                  value={regionName}
                  onChange={(e) => {
                    setRegionName(e.currentTarget.value);
                    setShowNameError(false);
                  }}
                  placeholder={t('recipes:region.regionNamePlaceholder')}
                  size="sm"
                  error={
                    showNameError
                      ? regionName.trim() === ''
                        ? t('recipes:region.regionNameRequired')
                        : regions.some(
                              (r) =>
                                r.name.toLowerCase() === regionName.trim().toLowerCase() &&
                                r.id !== editingRegion
                            )
                          ? t('recipes:region.regionNameExists')
                          : null
                      : null
                  }
                />
                <Group justify="space-between">
                  <Text size="xs" c="dimmed">
                    {t('recipes:region.points')}:{' '}
                    {isEditMode ? editablePoints.length : currentPoints.length}
                  </Text>
                  {isDrawing && currentPoints.length > 0 && (
                    <Button
                      variant="subtle"
                      color="red"
                      size="xs"
                      onClick={() => setCurrentPoints([])}
                    >
                      {t('recipes:region.clearPoints')}
                    </Button>
                  )}
                </Group>
              </Stack>
            </Card>
          )}

          {/* Tabs for Detection Area, Regions, Connections, and Advanced Settings */}
          <Card
            withBorder
            p="sm"
            radius="md"
            style={{
              backgroundColor: isDark
                ? theme.colors.dark?.[7] || theme.colors.gray[8]
                : theme.white,
              display: 'flex',
              flex: 1,
              flexDirection: 'column',
              minHeight: 200,
              overflow: 'hidden',
            }}
          >
            <Tabs
              value={activeTab}
              onChange={(value) => setActiveTab(value || 'regions')}
              style={{
                display: 'flex',
                flexDirection: 'column',
                height: '100%',
              }}
            >
              <Tabs.List>
                {isTrainDetection && (
                  <Tabs.Tab
                    value="detection-area"
                    leftSection={
                      <Badge size="xs" variant="filled" color={formValues.roi ? 'green' : 'red'}>
                        {formValues.roi ? '✓' : '!'}
                      </Badge>
                    }
                  >
                    {t('recipes:region.detectionArea')}
                  </Tabs.Tab>
                )}
                {!isTrainDetection && (
                  <>
                    <Tabs.Tab
                      value="regions"
                      leftSection={
                        <Badge size="xs" variant="filled">
                          {regions.length}
                        </Badge>
                      }
                    >
                      {t('recipes:region.regions')}
                    </Tabs.Tab>
                    <Tabs.Tab
                      value="connections"
                      leftSection={
                        <Badge size="xs" variant="filled" color="green">
                          {connections.length}
                        </Badge>
                      }
                    >
                      {t('recipes:region.connections')}
                    </Tabs.Tab>
                  </>
                )}
                <Tabs.Tab value="advanced" leftSection={<Icons.Settings size={16} />}>
                  {t('recipes:region.advanced', 'Advanced')}
                </Tabs.Tab>
              </Tabs.List>

              <Tabs.Panel
                value="regions"
                pt="sm"
                style={{ height: 'calc(100% - 40px)', overflow: 'hidden' }}
              >
                <ScrollArea style={{ height: '100%' }} scrollbarSize={8} type="scroll">
                  {regions.length === 0 ? (
                    <Center p="xl">
                      <Stack align="center" gap="xs">
                        <Icons.Polygon size={30} opacity={0.3} />
                        <Text size="sm" c="dimmed">
                          {t('recipes:region.noRegionsYet')}
                        </Text>
                      </Stack>
                    </Center>
                  ) : (
                    <Stack gap="xs">
                      {regions.map((region) => {
                        const hasConnections = connections.some(
                          (conn) => conn.sourceId === region.id || conn.destinationId === region.id
                        );

                        return (
                          <Paper
                            key={region.id}
                            p="xs"
                            withBorder
                            radius="sm"
                            style={{
                              borderLeft: `3px solid ${getRegionColor(region.id)}`,
                            }}
                          >
                            <Group justify="space-between" wrap="nowrap">
                              <Group gap="xs" style={{ flex: 1, minWidth: 0 }} wrap="nowrap">
                                <Box
                                  style={{
                                    backgroundColor: getRegionColor(region.id),
                                    borderRadius: '50%',
                                    flexShrink: 0,
                                    height: 12,
                                    width: 12,
                                  }}
                                />
                                <Tooltip label={region.name} disabled={region.name.length <= 15}>
                                  <Text
                                    size="sm"
                                    fw={500}
                                    style={{
                                      flex: 1,
                                      minWidth: 0,
                                      overflow: 'hidden',
                                      textOverflow: 'ellipsis',
                                      whiteSpace: 'nowrap',
                                    }}
                                  >
                                    {region.name}
                                  </Text>
                                </Tooltip>
                                {hasConnections && (
                                  <Badge
                                    size="xs"
                                    color="green"
                                    variant="dot"
                                    style={{ flexShrink: 0 }}
                                  >
                                    {t('recipes:region.connected')}
                                  </Badge>
                                )}
                              </Group>
                              {!isTrainDetection && (
                                <Group gap={4} style={{ flexShrink: 0 }}>
                                  <Tooltip label={t('recipes:region.edit')}>
                                    <ActionIcon
                                      size="sm"
                                      variant="subtle"
                                      onClick={() => handleEditRegion(region)}
                                    >
                                      <Icons.Edit size={14} />
                                    </ActionIcon>
                                  </Tooltip>
                                  <Tooltip label={t('recipes:region.delete')}>
                                    <ActionIcon
                                      size="sm"
                                      variant="subtle"
                                      color="red"
                                      onClick={() => handleDeleteRegion(region.id)}
                                    >
                                      <Icons.Trash size={14} />
                                    </ActionIcon>
                                  </Tooltip>
                                </Group>
                              )}
                            </Group>
                          </Paper>
                        );
                      })}
                    </Stack>
                  )}
                </ScrollArea>
              </Tabs.Panel>

              <Tabs.Panel
                value="connections"
                pt="sm"
                style={{ height: 'calc(100% - 40px)', overflow: 'hidden' }}
              >
                <Stack gap="sm" style={{ height: '100%', overflow: 'hidden' }}>
                  {/* Connection creator */}
                  {regions.length >= 2 && (
                    <Card
                      p="xs"
                      withBorder
                      radius="sm"
                      style={{
                        backgroundColor: isDark ? theme.colors.gray[9] : theme.colors.gray[0],
                        flexShrink: 0,
                      }}
                    >
                      <Stack gap="xs">
                        <Text size="xs" fw={600} c={isDark ? 'gray.4' : 'gray.7'}>
                          {t('recipes:region.createConnection')}
                        </Text>
                        <Group gap="xs" align="center" wrap="nowrap">
                          <Select
                            placeholder={t('recipes:region.from')}
                            size="xs"
                            value={sourceRegionId}
                            onChange={(value) => {
                              setSourceRegionId(value);
                              setConnectionError(null);
                            }}
                            data={regions.map((r) => ({
                              label: r.name,
                              value: r.id,
                            }))}
                            searchable
                            clearable
                            maxDropdownHeight={300}
                            style={{ flex: 1 }}
                            styles={{
                              dropdown: {
                                '&::WebkitScrollbar': {
                                  width: '6px',
                                },
                                '&::WebkitScrollbarThumb': {
                                  backgroundColor: isDark
                                    ? theme.colors.dark[4]
                                    : theme.colors.gray[4],
                                  borderRadius: '3px',
                                  opacity: 0,
                                  transition: 'opacity 0.2s ease',
                                },
                                '&::WebkitScrollbarTrack': {
                                  backgroundColor: 'transparent',
                                },
                                '&:focusWithin::WebkitScrollbarThumb': {
                                  opacity: 1,
                                },
                                '&:hover::WebkitScrollbarThumb': {
                                  opacity: 1,
                                },
                                maxHeight: '300px',
                                minWidth: '200px',
                                overflowY: 'auto',
                                scrollbarWidth: 'thin',
                              },
                              input: {
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                              },
                              option: {
                                overflow: 'hidden',
                                padding: '8px 12px',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                              },
                            }}
                          />
                          <Icons.ArrowRight
                            size={14}
                            color={theme.colors.green[5]}
                            style={{ flexShrink: 0 }}
                          />
                          <Select
                            placeholder={t('recipes:region.to')}
                            size="xs"
                            value={destinationRegionId}
                            onChange={(value) => {
                              setDestinationRegionId(value);
                              setConnectionError(null);
                            }}
                            data={regions
                              .filter((r) => r.id !== sourceRegionId)
                              .map((r) => ({
                                label: r.name,
                                value: r.id,
                              }))}
                            disabled={!sourceRegionId}
                            searchable
                            clearable
                            maxDropdownHeight={300}
                            style={{ flex: 1 }}
                            styles={{
                              dropdown: {
                                '&::WebkitScrollbar': {
                                  width: '6px',
                                },
                                '&::WebkitScrollbarThumb': {
                                  backgroundColor: isDark
                                    ? theme.colors.dark[4]
                                    : theme.colors.gray[4],
                                  borderRadius: '3px',
                                  opacity: 0,
                                  transition: 'opacity 0.2s ease',
                                },
                                '&::WebkitScrollbarTrack': {
                                  backgroundColor: 'transparent',
                                },
                                '&:focusWithin::WebkitScrollbarThumb': {
                                  opacity: 1,
                                },
                                '&:hover::WebkitScrollbarThumb': {
                                  opacity: 1,
                                },
                                maxHeight: '300px',
                                minWidth: '200px',
                                overflowY: 'auto',
                                scrollbarWidth: 'thin',
                              },
                              input: {
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                              },
                              option: {
                                overflow: 'hidden',
                                padding: '8px 12px',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                              },
                            }}
                          />
                          <Button
                            size="xs"
                            disabled={!sourceRegionId || !destinationRegionId}
                            onClick={handleSaveDirection}
                            color="green"
                            style={{ flexShrink: 0, minWidth: '60px' }}
                          >
                            {t('recipes:region.add')}
                          </Button>
                        </Group>
                        {connectionError && (
                          <Text size="xs" c="red">
                            {connectionError === 'This connection already exists'
                              ? t('recipes:region.connectionExists')
                              : connectionError}
                          </Text>
                        )}
                      </Stack>
                    </Card>
                  )}

                  <ScrollArea style={{ flex: 1, minHeight: 0 }} scrollbarSize={8} type="scroll">
                    {connections.length === 0 ? (
                      <Center p="xl">
                        <Stack align="center" gap="xs">
                          <Icons.ArrowRight size={30} opacity={0.3} />
                          <Text size="sm" c="dimmed">
                            {regions.length < 2
                              ? t('recipes:region.needTwoRegions')
                              : t('recipes:region.noConnectionsYet')}
                          </Text>
                        </Stack>
                      </Center>
                    ) : (
                      <Stack gap="xs">
                        {connections.map((conn) => {
                          const source = regions.find((r) => r.id === conn.sourceId);
                          const dest = regions.find((r) => r.id === conn.destinationId);

                          return (
                            <Paper
                              key={conn.id}
                              p="xs"
                              withBorder
                              radius="sm"
                              onMouseEnter={() => setHoveredConnection(conn.id)}
                              onMouseLeave={() => setHoveredConnection(null)}
                              style={{
                                backgroundColor:
                                  hoveredConnection === conn.id
                                    ? isDark
                                      ? theme.colors.green[9] + '20'
                                      : theme.colors.green[0]
                                    : undefined,
                                borderColor:
                                  hoveredConnection === conn.id ? theme.colors.green[5] : undefined,
                                transition: 'all 0.2s ease',
                              }}
                            >
                              <Group justify="space-between" wrap="nowrap">
                                <Group gap="xs" style={{ flex: 1, minWidth: 0 }} wrap="nowrap">
                                  <Box
                                    style={{
                                      backgroundColor: getRegionColor(conn.sourceId),
                                      borderRadius: '50%',
                                      flexShrink: 0,
                                      height: 10,
                                      width: 10,
                                    }}
                                  />
                                  <Tooltip
                                    label={source?.name}
                                    disabled={!source?.name || source.name.length <= 10}
                                  >
                                    <Text
                                      size="xs"
                                      fw={500}
                                      style={{
                                        maxWidth: '60px',
                                        overflow: 'hidden',
                                        textOverflow: 'ellipsis',
                                        whiteSpace: 'nowrap',
                                      }}
                                    >
                                      {source?.name}
                                    </Text>
                                  </Tooltip>
                                  <Icons.ArrowRight
                                    size={12}
                                    color={theme.colors.green[5]}
                                    style={{ flexShrink: 0 }}
                                  />
                                  <Box
                                    style={{
                                      backgroundColor: getRegionColor(conn.destinationId),
                                      borderRadius: '50%',
                                      flexShrink: 0,
                                      height: 10,
                                      width: 10,
                                    }}
                                  />
                                  <Tooltip
                                    label={dest?.name}
                                    disabled={!dest?.name || dest.name.length <= 10}
                                  >
                                    <Text
                                      size="xs"
                                      fw={500}
                                      style={{
                                        maxWidth: '60px',
                                        overflow: 'hidden',
                                        textOverflow: 'ellipsis',
                                        whiteSpace: 'nowrap',
                                      }}
                                    >
                                      {dest?.name}
                                    </Text>
                                  </Tooltip>
                                </Group>
                                <Tooltip label="Delete">
                                  <ActionIcon
                                    size="sm"
                                    variant="subtle"
                                    color="red"
                                    style={{ flexShrink: 0 }}
                                    onClick={() => {
                                      const newConnections = connections.filter(
                                        (c) => c.id !== conn.id
                                      );
                                      setConnections(newConnections);
                                      updateConnections(newConnections);
                                    }}
                                  >
                                    <Icons.Trash size={14} />
                                  </ActionIcon>
                                </Tooltip>
                              </Group>
                            </Paper>
                          );
                        })}
                      </Stack>
                    )}
                  </ScrollArea>
                </Stack>
              </Tabs.Panel>

              {/* Advanced Settings Tab */}
              <Tabs.Panel
                value="advanced"
                pt="sm"
                style={{ height: 'calc(100% - 40px)', overflow: 'hidden' }}
              >
                <ScrollArea style={{ height: '100%' }} scrollbarSize={8} type="scroll">
                  <Stack gap="md">
                    {/* Detection Point Setting */}
                    <Paper p="md" withBorder radius="md">
                      <Stack gap="sm">
                        <Group justify="space-between" align="flex-start">
                          <div style={{ flex: 1 }}>
                            <Group gap="xs" align="center">
                              <Text fw={500} size="sm">
                                {t('recipes:region.detectionPoint', '偵測點位置 (Detection Point)')}
                              </Text>
                              <Tooltip
                                label={t(
                                  'recipes:region.detectionPointInfoTooltip',
                                  '偵測點用於判斷物件是否通過計數線。選擇最適合您場景的偵測點位置。(Detection point is used to determine if an object has crossed the counting line. Choose the point that best suits your scenario.)'
                                )}
                                position="top"
                                multiline
                                w={300}
                              >
                                <ActionIcon variant="subtle" size="xs" color="dimmed">
                                  <Icons.InfoCircle size={14} />
                                </ActionIcon>
                              </Tooltip>
                            </Group>
                            <Text size="xs" c="dimmed" mt={4}>
                              {t(
                                'recipes:region.detectionPointDescription',
                                '選擇物件偵測框的哪個點作為計數基準 (Select which point of the bounding box to use for counting)'
                              )}
                            </Text>
                          </div>
                        </Group>
                        <Select
                          value={
                            formValues.detectionPoint ||
                            (formValues.taskType?.startsWith('trafficStatistics')
                              ? 'bottom-center'
                              : 'center')
                          }
                          onChange={(value) =>
                            setDetectionPoint(
                              value as 'center' | 'bottom-center' | 'any-corner' | undefined
                            )
                          }
                          data={[
                            {
                              disabled: false,
                              label: t('recipes:region.detectionPointCenter', '中心點 (Center)'),
                              value: 'center',
                            },
                            {
                              disabled: false,
                              label: t(
                                'recipes:region.detectionPointBottomCenter',
                                '底部中心 (Bottom Center)'
                              ),
                              value: 'bottom-center',
                            },
                            {
                              disabled: false,
                              label: t(
                                'recipes:region.detectionPointAnyCorner',
                                '任一角點 (Any Corner Point)'
                              ),
                              value: 'any-corner',
                            },
                          ]}
                          size="sm"
                          style={{ maxWidth: 300 }}
                          renderOption={({ option }) => (
                            <Tooltip
                              label={
                                option.value === 'center'
                                  ? t(
                                      'recipes:region.detectionPointCenterTooltip',
                                      '使用物件框的中心點進行偵測。適用於列車偵測或需要精確追蹤物件中心的場景。(Uses the center point of the object box for detection. Suitable for train detection or scenarios requiring precise center tracking.)'
                                    )
                                  : option.value === 'bottom-center'
                                    ? t(
                                        'recipes:region.detectionPointBottomCenterTooltip',
                                        '使用物件框底部的中心點進行偵測。最適合車輛計數，因為可以準確捕捉車輛通過路面的時刻。(Uses the bottom-center point of the object box. Best for vehicle counting as it accurately captures when vehicles pass over the road surface.)'
                                      )
                                    : t(
                                        'recipes:region.detectionPointAnyCornerTooltip',
                                        '當物件框的任一角點通過時即計數。適用於需要快速偵測或物件可能部分遮擋的情況。(Counts when any corner point of the object box passes. Suitable for scenarios requiring quick detection or where objects may be partially occluded.)'
                                      )
                              }
                              position="left"
                              multiline
                              w={350}
                            >
                              <div style={{ width: '100%' }}>{option.label}</div>
                            </Tooltip>
                          )}
                        />
                      </Stack>
                    </Paper>
                  </Stack>
                </ScrollArea>
              </Tabs.Panel>

              {/* Detection Area Tab for Train Detection */}
              {isTrainDetection && (
                <Tabs.Panel
                  value="detection-area"
                  pt="sm"
                  style={{ height: 'calc(100% - 40px)', overflow: 'hidden' }}
                >
                  <ScrollArea style={{ height: '100%' }} scrollbarSize={8} type="scroll">
                    <Stack gap="md">
                      {/* ROI Status */}
                      <Paper p="md" withBorder radius="md">
                        <Stack gap="sm">
                          <Group justify="space-between">
                            <Text size="sm" fw={600}>
                              {t('recipes:region.roiStatus', 'ROI Status')}
                            </Text>
                            {(regions.length > 0 || formValues.roi) && (
                              <Badge color="green" size="sm">
                                {t('recipes:region.configured')}
                              </Badge>
                            )}
                          </Group>

                          {isDrawing && (
                            <Text size="xs" c="dimmed">
                              {currentPoints.length === 0
                                ? t('recipes:region.firstCorner')
                                : currentPoints.length < 4
                                  ? t('recipes:region.secondCorner')
                                  : t('recipes:region.rectangleComplete')}
                            </Text>
                          )}

                          {!isDrawing && (regions.length > 0 || formValues.roi) && (
                            <>
                              <Divider />
                              <Group gap="md">
                                <Box>
                                  <Text size="xs" c="dimmed">
                                    {t('recipes:region.position')}
                                  </Text>
                                  <Text size="sm" fw={500}>
                                    {formValues.roi
                                      ? `(${Math.round(formValues.roi.x1)}, ${Math.round(formValues.roi.y1)})`
                                      : regions.length > 0
                                        ? `(${Math.round(regions[0].points[0].x)}, ${Math.round(regions[0].points[0].y)})`
                                        : '—'}
                                  </Text>
                                </Box>
                                <Box>
                                  <Text size="xs" c="dimmed">
                                    {t('recipes:region.size')}
                                  </Text>
                                  <Text size="sm" fw={500}>
                                    {formValues.roi
                                      ? `${Math.round(Math.abs(formValues.roi.x2 - formValues.roi.x1))} × ${Math.round(Math.abs(formValues.roi.y2 - formValues.roi.y1))} px`
                                      : regions.length > 0 && regions[0].points.length >= 2
                                        ? `${Math.round(Math.abs(regions[0].points[2].x - regions[0].points[0].x))} × ${Math.round(Math.abs(regions[0].points[2].y - regions[0].points[0].y))} px`
                                        : '—'}
                                  </Text>
                                </Box>
                              </Group>
                            </>
                          )}
                        </Stack>
                      </Paper>

                      {/* Train Direction Configuration */}
                      {!isDrawing && (regions.length > 0 || formValues.roi) && (
                        <Paper p="md" withBorder radius="md">
                          <Stack gap="md">
                            <Text size="sm" fw={600}>
                              {t(
                                'recipes:region.trainDirections',
                                '列車方向設定 (Train Direction Configuration)'
                              )}
                            </Text>

                            {/* Simplified Direction Control */}
                            <Paper
                              p="sm"
                              withBorder
                              style={{
                                backgroundColor: isDark
                                  ? theme.colors.dark[6]
                                  : theme.colors.gray[0],
                              }}
                            >
                              <Stack gap="sm">
                                <Text size="sm" fw={500}>
                                  {t(
                                    'recipes:region.leftSideDirection',
                                    '左側軌道方向 (Left Track Direction)'
                                  )}
                                </Text>
                                <SegmentedControl
                                  value={formValues.trainDirections?.upperbound || 'upward'}
                                  onChange={(value) => {
                                    // Always keep one upward, one downward
                                    if (value === 'upward') {
                                      setTrainDirections({
                                        lowerbound: 'downward',
                                        upperbound: 'upward',
                                      });
                                    } else {
                                      setTrainDirections({
                                        lowerbound: 'upward',
                                        upperbound: 'downward',
                                      });
                                    }
                                  }}
                                  data={[
                                    { label: t('recipes:region.upward', '上行'), value: 'upward' },
                                    {
                                      label: t('recipes:region.downward', '下行'),
                                      value: 'downward',
                                    },
                                  ]}
                                  size="sm"
                                  fullWidth
                                />
                              </Stack>
                            </Paper>
                          </Stack>
                        </Paper>
                      )}

                      {/* Clear ROI Button */}
                      {!isDrawing && (regions.length > 0 || formValues.roi) && (
                        <Button
                          size="sm"
                          variant="light"
                          color="red"
                          leftSection={<Icons.Trash size={14} />}
                          onClick={() => {
                            // Clear both regions and ROI for clean state
                            regions.forEach((r) => deleteRegion(r.id));
                            setROI(undefined);
                          }}
                          fullWidth
                        >
                          {t('recipes:region.clearROI', 'Clear ROI')}
                        </Button>
                      )}
                    </Stack>
                  </ScrollArea>
                </Tabs.Panel>
              )}
            </Tabs>
          </Card>
        </Box>
      </Flex>

      {/* Delete Region Modal */}
      <Modal
        opened={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        title={t('recipes:region.deleteTitle', 'Delete Region?')}
        centered
        size="sm"
        styles={{
          content: {
            backgroundColor: isDark ? theme.colors.dark?.[7] || theme.colors.gray[9] : theme.white,
          },
          header: {
            backgroundColor: isDark ? theme.colors.dark?.[7] || theme.colors.gray[9] : theme.white,
          },
        }}
      >
        <Stack gap="md">
          <Text size="sm">
            {regionToDelete && (
              <>
                {t('recipes:region.deleteMessage', 'Are you sure you want to delete the region')}{' '}
                <Text component="span" fw={600} c={isDark ? 'white' : 'dark'}>
                  "{regionToDelete.name}"
                </Text>
                ?
                {regionToDelete.connections.length > 0 && (
                  <>
                    {' '}
                    {t('recipes:region.deleteConnectionsWarning', 'This will also remove')}{' '}
                    <Text component="span" fw={600} c="orange">
                      {regionToDelete.connections.length} connection(s)
                    </Text>
                    .
                  </>
                )}
              </>
            )}
          </Text>
          <Group justify="space-between">
            <Button
              variant="outline"
              onClick={() => setShowDeleteModal(false)}
              style={{
                borderColor: isDark ? theme.colors.dark[4] : theme.colors.gray[4],
                color: isDark ? theme.colors.gray[3] : theme.colors.gray[7],
              }}
            >
              {t('common:button.cancel', 'Cancel')}
            </Button>
            <Button
              onClick={() => {
                performRegionDeletion(regionToDelete!.id);
                setShowDeleteModal(false);
              }}
              style={{
                '&:hover': {
                  backgroundColor: theme.colors.red[7],
                },
                backgroundColor: theme.colors.red[6],
              }}
            >
              {t('recipes:region.deleteConfirm', 'Delete Region')}
            </Button>
          </Group>
        </Stack>
      </Modal>
    </Paper>
  );
}
