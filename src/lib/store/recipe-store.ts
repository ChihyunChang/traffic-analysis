import { create } from 'zustand';

import type { Region, RegionConnection, RoadType, TaskType } from '../../types/recipe';
import { getBaseTaskType } from '../constants/task-types';
import type { APIModelLabel, UIModelLabel } from '../validator/model';
import { toAPILabel, toUILabel } from '../validator/model';
import type { RecipeResponse } from '../validator/recipe';
import { RecipeKind } from '../validator/recipe';

// Type guards to determine label format
function isAPIFormatLabel(label: unknown): label is APIModelLabel {
  return (
    typeof label === 'object' &&
    label !== null &&
    'label' in label &&
    'area_threshold' in label &&
    'height_threshold' in label &&
    'width_threshold' in label
  );
}

function isUIFormatLabel(label: unknown): label is UIModelLabel {
  return (
    typeof label === 'object' &&
    label !== null &&
    'name' in label &&
    'areaThreshold' in label &&
    'heightThreshold' in label &&
    'widthThreshold' in label
  );
}

// Helper function to convert any label format to UI format
function normalizeToUILabel(label: unknown, index: number): UIModelLabel {
  if (isAPIFormatLabel(label)) {
    return toUILabel(label, index);
  }

  if (isUIFormatLabel(label)) {
    return label;
  }

  // Fallback for partial/legacy formats - assume it's a partial UI label
  const partialLabel = label as Partial<UIModelLabel & APIModelLabel>;
  return {
    areaThreshold: partialLabel.areaThreshold ?? partialLabel.area_threshold ?? 0,
    color: partialLabel.color || '#1890ff',
    confidence: partialLabel.confidence ?? 0.75,
    enabled: partialLabel.enabled !== false,
    heightThreshold: partialLabel.heightThreshold ?? partialLabel.height_threshold ?? 0,
    id: partialLabel.id || `label_${index}`,
    name: partialLabel.name || partialLabel.label || `Label ${index + 1}`,
    widthThreshold: partialLabel.widthThreshold ?? partialLabel.width_threshold ?? 0,
    ...(partialLabel.vehicleCategory && { vehicleCategory: partialLabel.vehicleCategory }),
    ...(partialLabel.categorize && { categorize: partialLabel.categorize }),
  };
}

// API payload types - updated for OpenAPI spec
// TrainDetectionPayload - for train_detection_* recipes
export interface TrainDetectionPayload {
  models: Array<{
    confidence: number;
    width_threshold: number;
    height_threshold: number;
    area_threshold?: number;
    color: string;
    label: string;
    categorize?: string;
  }>;
  recipe_kind:
    | RecipeKind.TRAIN_DETECTION_TRA
    | RecipeKind.TRAIN_DETECTION_THSR
    | RecipeKind.TRAIN_DETECTION_METRO; // API expects these exact values
  // Legacy fields removed - using recipe_kind as single source of truth
  frame?: string;
  points: Array<{ x: number; y: number }>;
  direction: {
    left: 'up' | 'down';
    right: 'up' | 'down';
  };
  modelops_id: number;
  description?: string;
  name?: string;
  inference_step?: number;
  sub_type?: string;
  color?: string; // Color for the detection area
  params?: {
    frame_step: number;
    determination_method: string;
  };
}

// TrafficStatisticsPayload - for traffic_statistics_* recipes
export interface TrafficStatisticsPayload {
  models: Array<{
    confidence: number;
    width_threshold: number;
    height_threshold: number;
    area_threshold?: number;
    color: string;
    label: string;
    categorize?: string;
  }>;
  recipe_kind:
    | RecipeKind.TRAFFIC_STATISTICS_STRAIGHT_ROAD
    | RecipeKind.TRAFFIC_STATISTICS_INTERSECTION
    | RecipeKind.TRAFFIC_STATISTICS_T_JUNCTION; // API expects these exact values
  // Legacy fields removed - using recipe_kind as single source of truth
  frame?: string;
  polygons: Array<{
    id: string;
    name?: string;
    points: Array<{ x: number; y: number }>;
    color?: string;
  }>;
  routes: Array<{
    from: string;
    to: string;
  }>;
  modelops_id: number;
  description?: string;
  name?: string;
  inference_step?: number;
  sub_type?: string;
  params?: {
    frame_step: number;
    determination_method: string;
  };
}

// For backward compatibility, keep the old names as aliases
export type TrainTypePayload = TrainDetectionPayload;
export type IntersectionTypePayload = TrafficStatisticsPayload;

// Recipe form values interface
export interface RecipeFormValues {
  // Basic info
  name: string;
  description: string;
  showNameError?: boolean;

  // Task type
  taskType: TaskType | '';
  sceneType?: string;
  roadType?: RoadType; // For intersection subtype (e.g., "crossroads")

  // Video
  videoId?: string;
  videoFile?: File | null;
  videoName?: string;
  videoWidth?: number;
  videoHeight?: number;
  extractedFrame?: string | null;
  extractedFrameTime?: number | null;
  extractedFrameFilename?: string; // For API payload
  
  // Display dimensions for UI
  displayWidth?: number;
  displayHeight?: number;
  
  // Scale factors for coordinate transformation
  scaleX?: number;
  scaleY?: number;

  // Regions
  regions: Region[];
  connections?: RegionConnection[];

  // Points for train detection region (polygon)
  points?: Array<{ x: number; y: number }>;

  // Train direction configuration for train detection tasks
  // Supports multiple tracks with different directions
  trainDirections?: {
    upperbound: 'upward' | 'downward';
    lowerbound: 'upward' | 'downward';
  };

  // Detection point for counting
  detectionPoint?: 'center' | 'bottom-center' | 'any-corner';

  // Frame processing frequency (every N seconds)
  frameFrequency?: number;

  // Model config
  modelId: string;
  modelName?: string;
  confidenceThreshold: number;
  classFilter?: string[];
  inferenceStep?: number;

  // Model configuration with labels
  modelConfig?: {
    modelId: string;
    confidence: number;
    labels: UIModelLabel[];
  };
}

// Helper functions for loadRecipeForEdit
const extractFrameData = (existingRecipe: RecipeResponse) => {
  const existingRecipeWithFrame = existingRecipe as RecipeResponse & { frameImageUrl?: string };
  
  if (existingRecipeWithFrame.frameImageUrl) {
    return JSON.stringify({
      filename: 'frame_capture.jpg',
      frameTime: 0,
      imageDataUrl: existingRecipeWithFrame.frameImageUrl,
      objects: [],
      timestamp: 0,
    });
  }
  
  if (existingRecipe.extractedFrame) {
    return JSON.stringify({
      filename: 'frame_capture.jpg',
      imageDataUrl: existingRecipe.extractedFrame,
      timestamp: existingRecipe.extractedFrameTime || 0,
    });
  }
  
  return null;
};

const calculateMaxCoordinates = (existingRecipe: RecipeResponse) => {
  let maxX = 0;
  let maxY = 0;
  
  existingRecipe.regions?.forEach(region => {
    region.points.forEach(point => {
      maxX = Math.max(maxX, point.x);
      maxY = Math.max(maxY, point.y);
    });
  });
  
  existingRecipe.points?.forEach(point => {
    maxX = Math.max(maxX, point.x);
    maxY = Math.max(maxY, point.y);
  });
  
  return { maxX, maxY };
};

const inferVideoDimensions = (maxX: number, maxY: number) => {
  const displayWidth = 720;
  const displayHeight = 480;
  
  // If coordinates are within display bounds, use display dimensions
  if (maxX <= displayWidth * 1.2 && maxY <= displayHeight * 1.2) {
    return { videoHeight: displayHeight, videoWidth: displayWidth };
  }
  
  // Common video resolutions
  const commonWidths = [1920, 1280, 1024, 960, 854, 640];
  const commonHeights = [1080, 720, 576, 540, 480, 360];
  
  let closestWidth = commonWidths[0];
  let closestHeight = commonHeights[0];
  let minDiff = Math.abs(maxX - closestWidth) + Math.abs(maxY - closestHeight);
  
  for (const w of commonWidths) {
    for (const h of commonHeights) {
      const diff = Math.abs(maxX - w) + Math.abs(maxY - h);
      if (diff < minDiff) {
        minDiff = diff;
        closestWidth = w;
        closestHeight = h;
      }
    }
  }
  
  if (minDiff < 200) {
    return { videoHeight: closestHeight, videoWidth: closestWidth };
  }
  
  return { videoHeight: Math.ceil(maxY), videoWidth: Math.ceil(maxX) };
};

const getFrameUrl = (extractedFrameData: string | null, existingRecipe: RecipeResponse) => {
  if (extractedFrameData) {
    try {
      const frameData = JSON.parse(extractedFrameData);
      if (frameData.imageDataUrl) {
        return frameData.imageDataUrl;
      }
    } catch (parseError) {
      console.warn('Could not parse frame data:', parseError);
    }
  }
  
  const existingRecipeWithFrame = existingRecipe as RecipeResponse & { frameImageUrl?: string };
  return existingRecipeWithFrame.frameImageUrl ?? existingRecipe.extractedFrame ?? '';
};

const loadImageDimensions = async (frameUrl: string) => {
  const { constructRecipeFrameUrl } = await import('../utils/image-utils');
  const img = new Image();
  img.crossOrigin = 'anonymous';
  
  const token = localStorage.getItem('token');
  const fullUrl = constructRecipeFrameUrl(frameUrl);
  
  if (!fullUrl.startsWith('data:')) {
    const response = await fetch(fullUrl, {
      headers: {
        'Authorization': token ? `Token ${token}` : '',
      },
    });
    
    if (!response.ok) {
      throw new Error(`Failed to fetch image: ${response.status}`);
    }
    
    const blob = await response.blob();
    const objectUrl = URL.createObjectURL(blob);
    
    return new Promise<{ width: number; height: number }>((resolve, reject) => {
      img.onload = () => {
        const width = img.naturalWidth || img.width;
        const height = img.naturalHeight || img.height;
        URL.revokeObjectURL(objectUrl);
        resolve({ height, width });
      };
      
      img.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        reject(new Error('Failed to load image'));
      };
      
      img.src = objectUrl;
    });
  }
  
  // For data URLs
  return new Promise<{ width: number; height: number }>((resolve, reject) => {
    img.onload = () => {
      resolve({ 
        height: img.naturalHeight || img.height, 
        width: img.naturalWidth || img.width 
      });
    };
    
    img.onerror = () => {
      reject(new Error('Failed to load data URL image'));
    };
    
    img.src = fullUrl;
  });
};

const transformCoordinates = (
  coords: { x: number; y: number }[], 
  scaleX: number, 
  scaleY: number
) => {
  // Always transform if scale factors are not 1
  if (scaleX === 1 && scaleY === 1) return coords;
  return coords.map(point => ({
    x: Math.round(point.x / scaleX),
    y: Math.round(point.y / scaleY),
  }));
};

const mapDetectionPoint = (determinationMethod?: string) => {
  if (!determinationMethod) return 'center';
  if (determinationMethod === 'bottom_center') return 'bottom-center';
  if (determinationMethod === 'any_corner_point') return 'any-corner';
  return 'center';
};

const prepareFormValues = (
  existingRecipe: RecipeResponse,
  extractedFrameData: string | null,
  transformedRegions: Region[],
  transformedPoints: { x: number; y: number }[] | undefined,
  dimensions: {
    displayWidth: number;
    displayHeight: number;
    videoWidth: number;
    videoHeight: number;
    scaleX: number;
    scaleY: number;
  }
): RecipeFormValues => {
  const { displayWidth, displayHeight, videoWidth, videoHeight, scaleX, scaleY } = dimensions;
  
  return {
    classFilter: existingRecipe.classFilter || [],
    confidenceThreshold: existingRecipe.confidenceThreshold || 0.7,
    connections: existingRecipe.connections || [],
    description: existingRecipe.description || '',
    detectionPoint: mapDetectionPoint(existingRecipe.params?.determination_method),
    extractedFrame: extractedFrameData,
    extractedFrameFilename: existingRecipe.extractedFrame ? 'frame_capture.jpg' : '',
    extractedFrameTime: existingRecipe.extractedFrameTime || null,
    displayWidth,
    frameFrequency: existingRecipe.params?.frame_step ?? 5,
    displayHeight,
    inferenceStep: existingRecipe.inferenceStep || 5,
    modelConfig: existingRecipe.modelConfig
      ? {
          confidence: existingRecipe.confidenceThreshold || 0.5,
          labels: existingRecipe.modelConfig.labels.map((label, index) =>
            normalizeToUILabel(label, index)
          ),
          modelId: existingRecipe.modelId,
        }
      : undefined,
    modelId: existingRecipe.modelId,
    modelName: existingRecipe.modelName || '',
    name: existingRecipe.name,
    points: transformedPoints,
    regions: transformedRegions,
    roadType: existingRecipe.roadType,
    scaleX: scaleX,
    scaleY: scaleY,
    sceneType: '',
    taskType: existingRecipe.taskType as TaskType,
    trainDirections: existingRecipe.trainDirections,
    videoFile: null,
    videoHeight: videoHeight,
    videoId: existingRecipe.videoId || '',
    videoName: existingRecipe.videoName || '',
    videoWidth: videoWidth,
  };
};

// Initial form state
const initialFormState: RecipeFormValues = {
  classFilter: ['car', 'truck', 'bus', 'person'],

  confidenceThreshold: 0.5,

  connections: [] as RegionConnection[],

  description: '',

  // Detection point - default to center (train detection default)
  detectionPoint: 'center' as const,

  extractedFrame: null,

  extractedFrameFilename: '',

  extractedFrameTime: null,

  // Frame frequency - default to 5 seconds (train detection default)
  frameFrequency: 5,

  inferenceStep: 3,

  modelConfig: undefined,

  // Model config
  modelId: '',

  modelName: '',

  
  // Display dimensions - default to 720x480
displayWidth: 720,

  
  
// Basic info
name: '',

  
  

displayHeight: 480,

  

// Points for train detection
points: undefined,

  
// Regions
regions: [] as Region[],

  
  
roadType: undefined,

  
  

// Scale factors default to 1 (no scaling)
scaleX: 1,

  



scaleY: 1,

  
  



sceneType: '',

  



// Task type
taskType: '',
  
  
  

// Train directions - default to upward/downward
trainDirections: {
    lowerbound: 'downward',
    upperbound: 'upward',
  },
  

videoFile: null,
  
  
  // Video
videoId: '',
  videoName: '',
};

// Step completion state
interface StepCompletionState {
  step0: boolean; // Task type and video
  step1: boolean; // Region setup
  step2: boolean; // Model config
}

// Recipe state interface
interface RecipeState {
  // Recipe list state
  recipes: RecipeResponse[];
  isLoading: boolean;
  error: string | null;
  showNameError?: boolean;

  // UI state for recipe creation
  activeStep: number;
  isDirty: boolean;
  isSaving: boolean;
  isLoadingEdit: boolean;
  stepCompleted: StepCompletionState;

  // Form data for recipe creation
  formValues: RecipeFormValues;

  // List actions
  setRecipes: (recipes: RecipeResponse[]) => void;
  addRecipe: (recipe: RecipeResponse) => void;
  removeRecipe: (id: string) => void;
  updateRecipe: (id: string, data: Partial<RecipeResponse>) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;

  // Creation step actions
  nextStep: () => void;
  previousStep: () => void;
  setActiveStep: (step: number) => void;
  updateForm: (values: Partial<RecipeFormValues>) => void;
  resetForm: () => void;
  setIsSaving: (saving: boolean) => void;
  setIsLoadingEdit: (loading: boolean) => void;
  markStepCompleted: (step: number, completed: boolean) => void;

  // Task type
  setTaskType: (taskType: TaskType | '') => void;
  setRoadType: (roadType: RoadType) => void;
  setShowNameError: (show: boolean) => void;

  // Video
  setVideo: (videoId: string, file?: File | null) => void;
  setVideoDimensions: (width: number, height: number) => void;
  setDisplayDimensions: (width: number, height: number) => void;
  calculateScaleFactors: () => void;
  setExtractedFrame: (frame: string | null, time: number | null, filename?: string) => void;
  clearVideoData: () => void;

  // Regions
  addRegion: (region: Region) => void;
  updateRegion: (region: Region) => void;
  deleteRegion: (regionId: string) => void;
  updateConnections: (connections: RegionConnection[]) => void;
  setPoints: (points: RecipeFormValues['points']) => void;
  setTrainDirections: (
    directions: { upperbound: 'upward' | 'downward'; lowerbound: 'upward' | 'downward' } | undefined
  ) => void;
  setDetectionPoint: (point: 'center' | 'bottom-center' | 'any-corner' | undefined) => void;
  setFrameFrequency: (frequency: number | undefined) => void;
  clearRegionsData: () => void;

  // Model configuration
  setModel: (modelId: string, modelName?: string) => void;

  // Edit mode
  loadRecipeForEdit: (recipeId: string) => Promise<void>;
  setConfidenceThreshold: (threshold: number) => void;
  setClassFilter: (classes: string[]) => void;
  setModelConfig: (config: RecipeFormValues['modelConfig']) => void;
  clearModelData: () => void;

  // API payload generation
  generateAPIPayload: () => TrainTypePayload | IntersectionTypePayload | null;
}

export const useRecipeStore = create<RecipeState>((set) => ({
  // UI state for recipe creation - start at step 0, which is now task type with video
  activeStep: 0,

  addRecipe: (recipe) =>
    set((state) => ({
      recipes: [...state.recipes, recipe],
    })),

  // Regions
  addRegion: (region) =>
    set((state) => ({
      formValues: {
        ...state.formValues,
        regions: [...state.formValues.regions, region],
      },
      isDirty: true,
    })),

  clearModelData: () =>
    set((state) => {
      // Check task type prefix similar to model filtering
      const taskTypePrefix = state.formValues.taskType ? state.formValues.taskType.split('_').slice(0, 2).join('_') : '';
      
      // Set defaults based on task type prefix
      const defaultFrameFrequency = taskTypePrefix === 'traffic_statistics' ? 2 : 5;
      
      return {
        formValues: {
          ...state.formValues,
          classFilter: ['car', 'truck', 'bus', 'person'],
          confidenceThreshold: 0.5,
          frameFrequency: defaultFrameFrequency,
          inferenceStep: 3,
          modelConfig: undefined,
          modelId: '',
          modelName: '',
        },
        stepCompleted: {
          ...state.stepCompleted,
          step2: false,
        },
      };
    }),

  clearRegionsData: () =>
    set((state) => ({
      formValues: {
        ...state.formValues,
        connections: [],
        points: undefined,
        regions: [],
        trainDirections: {
          lowerbound: 'downward',
          upperbound: 'upward',
        },
      },
      stepCompleted: {
        ...state.stepCompleted,
        step1: false,
      },
    })),

  // Clear functions for going back
  clearVideoData: () =>
    set((state) => ({
      formValues: {
        ...state.formValues,
        displayHeight: 480,
        displayWidth: 720,
        extractedFrame: null,
        extractedFrameFilename: '',
        extractedFrameTime: null,
        scaleX: 1,
        scaleY: 1,
        videoFile: null,
        videoHeight: undefined,
        videoId: '',
        videoName: '',
        videoWidth: undefined,
      },
      stepCompleted: {
        ...state.stepCompleted,
        step0: false,
      },
    })),

  deleteRegion: (regionId) =>
    set((state) => ({
      formValues: {
        ...state.formValues,
        // Also remove connections related to this region
        connections:
          state.formValues.connections?.filter(
            (conn) => conn.sourceId !== regionId && conn.destinationId !== regionId
          ) ?? [],

        regions: state.formValues.regions.filter((r) => r.id !== regionId),
      },
      isDirty: true,
    })),

  error: null,

  // Form data for recipe creation
  formValues: initialFormState,

  // Generate API payload based on task type
  generateAPIPayload: () => {
    const state = useRecipeStore.getState();
    const { formValues } = state;

    if (!formValues.modelConfig || !formValues.extractedFrame) {
      return null;
    }

    // Parse model ID - it should be a number for the API
    const modelId = parseInt(formValues.modelId, 10);
    if (isNaN(modelId) || modelId <= 0) {
      return null;
    }

    // Prepare models array from modelConfig labels
    const models = formValues.modelConfig.labels
      .filter((label) => label.enabled === true)
      .map((label) => {
        const apiLabel = toAPILabel(label);
        return {
          area_threshold: apiLabel.area_threshold,
          color: apiLabel.color,
          confidence: apiLabel.confidence,
          height_threshold: apiLabel.height_threshold,
          label: apiLabel.label,
          width_threshold: apiLabel.width_threshold,
          // Include categorize field if present after conversion
          ...(apiLabel.categorize && { categorize: apiLabel.categorize }),
        };
      });

    // Get base task type (traffic_statistics or train_detection)
    const baseTaskType = getBaseTaskType(formValues.taskType);

    if (baseTaskType === 'train_detection') {
      // Train detection requires points
      if (!formValues.points || formValues.points.length < 3) {
        return null;
      }

      const shouldIncludeFrame =
        formValues.extractedFrame &&
        (formValues.extractedFrame.startsWith('data:') ||
          (typeof formValues.extractedFrame === 'string' &&
            formValues.extractedFrame.includes('imageDataUrl')));

      // Apply scale transformation to points
      const { scaleX = 1, scaleY = 1 } = formValues;
      const points = formValues.points.map((p) => ({
        x: Math.round(p.x * scaleX),
        y: Math.round(p.y * scaleY),
      }));

      // Map train directions from UI to API format
      // UI: upperbound/lowerbound with values 'upward'/'downward'
      // API: left/right with values 'up'/'down'
      // Rule: When left is upward, right is downward (and vice versa)
      const direction: TrainTypePayload['direction'] = {
        left: formValues.trainDirections?.upperbound === 'upward' ? 'up' : 'down',
        right: formValues.trainDirections?.upperbound === 'upward' ? 'down' : 'up',
      };

      // Determine train subtype from task type
      const subtype = (() => {
        if (formValues.taskType.includes('_metro')) return 'metro';
        if (formValues.taskType.includes('_thsr')) return 'thsr';
        return 'tra'; // default (includes _tra and any other cases)
      })();

      // Map task type to proper recipe_kind for API
      const recipe_kind: TrainDetectionPayload['recipe_kind'] = (() => {
        if (subtype === 'metro') return RecipeKind.TRAIN_DETECTION_METRO;
        if (subtype === 'thsr') return RecipeKind.TRAIN_DETECTION_THSR;
        return RecipeKind.TRAIN_DETECTION_TRA;
      })();

      const payload: TrainDetectionPayload = {
        ...(shouldIncludeFrame && { frame: formValues.extractedFrame }),
        direction,
        modelops_id: modelId,
        models,
        points,
        recipe_kind,
        // Send both name and description fields
        ...(formValues.name && { name: formValues.name }),
        ...(formValues.description && { description: formValues.description }),
        // Add inference step if provided
        ...(formValues.inferenceStep && { inference_step: formValues.inferenceStep }),
        // Include color from the first region if available
        ...(formValues.regions &&
          formValues.regions.length > 0 &&
          formValues.regions[0].color && { color: formValues.regions[0].color }),
        // Add params object with frame_step and determination_method
        params: {
          determination_method: (() => {
            if (formValues.detectionPoint === 'bottom-center') return 'bottom_center';
            if (formValues.detectionPoint === 'any-corner') return 'any_corner_point';
            return 'center';
          })(),
          frame_step: formValues.frameFrequency ?? 5, // Default for train detection
        },
      };

      return payload;
    } else if (baseTaskType === 'traffic_statistics') {
      // Traffic statistics requires polygons and routes
      if (!formValues.regions || formValues.regions.length === 0) {
        return null;
      }

      const shouldIncludeFrame =
        formValues.extractedFrame &&
        (formValues.extractedFrame.startsWith('data:') ||
          (typeof formValues.extractedFrame === 'string' &&
            formValues.extractedFrame.includes('imageDataUrl')));

      // Map task type to proper recipe_kind for API
      const recipe_kind: TrafficStatisticsPayload['recipe_kind'] =
        formValues.taskType.includes('intersection') || formValues.taskType.includes('cross')
          ? RecipeKind.TRAFFIC_STATISTICS_INTERSECTION
          : formValues.taskType.includes('t_junction')
            ? RecipeKind.TRAFFIC_STATISTICS_T_JUNCTION
            : RecipeKind.TRAFFIC_STATISTICS_STRAIGHT_ROAD;

      // Apply scale transformation to region points
      const { scaleX = 1, scaleY = 1 } = formValues;
      
      const payload: TrafficStatisticsPayload = {
        ...(shouldIncludeFrame && { frame: formValues.extractedFrame }),
        modelops_id: modelId,
        models,
        polygons: formValues.regions.map((region) => ({
          id: region.id,
          name: region.name,
          points: region.points.map((p) => ({
            x: Math.round(p.x * scaleX),
            y: Math.round(p.y * scaleY),
          })),
          ...(region.color && { color: region.color }),
        })),
        recipe_kind,
        routes:
          formValues.connections?.map((conn) => ({
            from: conn.sourceId,
            to: conn.destinationId,
          })) || [],
        // Send both name and description fields
        ...(formValues.name && { name: formValues.name }),
        ...(formValues.description && { description: formValues.description }),
        // Add inference step if provided
        ...(formValues.inferenceStep && { inference_step: formValues.inferenceStep }),
        // Add params object with frame_step and determination_method
        params: {
          determination_method: (() => {
            if (formValues.detectionPoint === 'bottom-center') return 'bottom_center';
            if (formValues.detectionPoint === 'any-corner') return 'any_corner_point';
            return 'center';
          })(),
          frame_step: formValues.frameFrequency ?? 2, // Default for traffic statistics
        },
      };

      return payload;
    }

    return null;
  },

  isDirty: false,

  isLoading: false,

  isLoadingEdit: false,
  isSaving: false,

  // Load recipe data for editing
  loadRecipeForEdit: async (recipeId: string) => {
    // Set loading state
    set({ error: null, isLoadingEdit: true });

    try {
      // Fetch recipe from API
      const { recipeService } = await import('../api/recipe-service');
      const recipe = await recipeService.getRecipe(recipeId);

      // Add to store
      useRecipeStore.getState().addRecipe(recipe);

      const existingRecipe = recipe;
      
      // Extract frame data
      const extractedFrameData = extractFrameData(existingRecipe);
      
      // Calculate max coordinates
      const { maxX, maxY } = calculateMaxCoordinates(existingRecipe);
      
      // Infer initial video dimensions from coordinates
      let { videoWidth, videoHeight } = inferVideoDimensions(maxX, maxY);
      
      // Try to get actual dimensions from frame image
      const frameUrl = getFrameUrl(extractedFrameData, existingRecipe);
      
      if (frameUrl) {
        try {
          const dimensions = await loadImageDimensions(frameUrl);
          videoWidth = dimensions.width;
          videoHeight = dimensions.height;
        } catch (error) {
          console.warn('Could not determine video dimensions from frame, using inferred dimensions', error);
        }
      }
      
      // Calculate scale factors
      const displayWidth = 720;
      const displayHeight = 480;
      const scaleX = videoWidth / displayWidth;
      const scaleY = videoHeight / displayHeight;
      
      // Transform regions
      const transformedRegions = (existingRecipe.regions ?? []).map(region => ({
        ...region,
        points: transformCoordinates(region.points, scaleX, scaleY),
      }));
      
      // Transform points
      const transformedPoints = existingRecipe.points
        ? transformCoordinates(existingRecipe.points, scaleX, scaleY)
        : undefined;

      // Prepare form values
      const formValues = prepareFormValues(
        existingRecipe,
        extractedFrameData,
        transformedRegions,
        transformedPoints,
        {
          displayHeight,
          displayWidth,
          scaleX,
          scaleY,
          videoHeight,
          videoWidth,
        }
      );

      // Update state
      set({
        activeStep: 0,
        formValues,
        isDirty: false,
        isLoadingEdit: false,
        stepCompleted: {
          step0: true, // Task type already selected
          step1: true, // Regions configured
          step2: true, // Model configured
        },
      });
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : 'Failed to load recipe',
        isLoadingEdit: false,
      });
    }
  },

  markStepCompleted: (step, completed) =>
    set((state) => ({
      stepCompleted: {
        ...state.stepCompleted,
        [`step${step}`]: completed,
      },
    })),

  // Creation step actions
  nextStep: () =>
    set((state) => ({
      activeStep: Math.min(state.activeStep + 1, 2), // 3 total steps (0-2)
    })),

  previousStep: () =>
    set((state) => ({
      activeStep: Math.max(state.activeStep - 1, 0),
    })),

  // Recipe list state
  recipes: [],

  removeRecipe: (id) =>
    set((state) => ({
      recipes: state.recipes.filter((recipe) => recipe.id !== id),
    })),

  resetForm: () =>
    set({
      activeStep: 0,
      formValues: initialFormState,
      isDirty: false,
      stepCompleted: {
        step0: false,
        step1: false,
        step2: false,
      },
    }),

  setActiveStep: (step) => set({ activeStep: step }),

  setClassFilter: (classes) =>
    set((state) => ({
      formValues: {
        ...state.formValues,
        classFilter: classes,
      },
      isDirty: true,
    })),

  setConfidenceThreshold: (threshold) =>
    set((state) => ({
      formValues: {
        ...state.formValues,
        confidenceThreshold: threshold,
      },
      isDirty: true,
    })),

  setDetectionPoint: (point) =>
    set((state) => ({
      formValues: {
        ...state.formValues,
        detectionPoint: point,
      },
      isDirty: true,
    })),

  setError: (error) => set({ error }),

  setExtractedFrame: (frame, time, filename = '') =>
    set((state) => ({
      formValues: {
        ...state.formValues,
        extractedFrame: frame,
        extractedFrameFilename: filename || 'frame.jpg',
        extractedFrameTime: time,
      },
      isDirty: true,
    })),
  setFrameFrequency: (frequency) =>
    set((state) => ({
      formValues: {
        ...state.formValues,
        frameFrequency: frequency,
      },
      isDirty: true,
    })),

  setIsLoadingEdit: (isLoadingEdit) => set({ isLoadingEdit }),

  setIsSaving: (isSaving) => set({ isSaving }),

  setLoading: (isLoading) => set({ isLoading }),

  
  setDisplayDimensions: (width, height) =>
    set((state) => {
      const newState = {
        formValues: {
          ...state.formValues,
          displayWidth: width,
          displayHeight: height,
        },
      };
      // Recalculate scale factors
      const { videoWidth, videoHeight } = state.formValues;
      if (videoWidth && videoHeight && width > 0 && height > 0) {
        newState.formValues.scaleX = videoWidth / width;
        newState.formValues.scaleY = videoHeight / height;
      }
      return newState;
    }),

  // Model configuration
setModel: (modelId, modelName = '') =>
    set((state) => ({
      formValues: {
        ...state.formValues,
        modelId,
        modelName,
      },
      isDirty: true,
    })),

  calculateScaleFactors: () =>
    set((state) => {
      const { videoWidth, videoHeight, displayWidth = 720, displayHeight = 480 } = state.formValues;
      if (videoWidth && videoHeight && displayWidth > 0 && displayHeight > 0) {
        return {
          formValues: {
            ...state.formValues,
            scaleX: videoWidth / displayWidth,
            scaleY: videoHeight / displayHeight,
          },
        };
      }
      return state;
    }),

  
  setModelConfig: (config) =>
    set((state) => ({
      formValues: {
        ...state.formValues,
        modelConfig: config,
      },
      isDirty: true,
    })),

  
setPoints: (points) =>
    set((state) => ({
      formValues: {
        ...state.formValues,
        points,
      },
      isDirty: true,
    })),

  // List actions
setRecipes: (recipes) => set({ recipes }),

  
  setRoadType: (roadType) =>
    set((state) => ({
      formValues: { ...state.formValues, roadType },
      isDirty: true,
    })),

  
setShowNameError: (show) =>
    set((state) => ({
      formValues: { ...state.formValues, showNameError: show },
    })),

  
  // Task type
setTaskType: (taskType) =>
    set((state) => {
      // Check task type prefix similar to model filtering
      const taskTypePrefix = taskType ? taskType.split('_').slice(0, 2).join('_') : '';
      
      // Set defaults based on task type prefix
      let defaultFrameFrequency = 5; // Default for train_detection
      let defaultDetectionPoint: 'center' | 'bottom-center' = 'center'; // Default for train_detection
      
      if (taskTypePrefix === 'traffic_statistics') {
        defaultFrameFrequency = 2;
        defaultDetectionPoint = 'bottom-center';
      }
      
      return {
        formValues: { 
          ...state.formValues, 
          taskType,
          // Always set the defaults when task type changes
          frameFrequency: defaultFrameFrequency,
          detectionPoint: defaultDetectionPoint
        },
        isDirty: true,
      };
    }),

  
setTrainDirections: (directions) =>
    set((state) => ({
      formValues: {
        ...state.formValues,
        trainDirections: directions,
      },
      isDirty: true,
    })),

  // Video
setVideo: (videoId, file = null) =>
    set((state) => ({
      formValues: {
        ...state.formValues,
        videoFile: file,
        videoId,
        videoName: file?.name || '',
      },
      isDirty: true,
    })),

  setVideoDimensions: (width, height) =>
    set((state) => {
      const newState = {
        formValues: {
          ...state.formValues,
          videoHeight: height,
          videoWidth: width,
        },
      };
      // Calculate scale factors after setting video dimensions
      const { displayWidth = 720, displayHeight = 480 } = state.formValues;
      if (displayWidth > 0 && displayHeight > 0) {
        newState.formValues.scaleX = width / displayWidth;
        newState.formValues.scaleY = height / displayHeight;
      }
      return newState;
    }),

  stepCompleted: {
    step0: false,
    step1: false,
    step2: false,
  },

  updateConnections: (connections) =>
    set((state) => ({
      formValues: {
        ...state.formValues,
        connections,
      },
      isDirty: true,
    })),

  updateForm: (values) =>
    set((state) => ({
      formValues: { ...state.formValues, ...values },
      isDirty: true,
    })),

  updateRecipe: (id, data) =>
    set((state) => ({
      recipes: state.recipes.map((recipe) => (recipe.id === id ? { ...recipe, ...data } : recipe)),
    })),

  updateRegion: (region) =>
    set((state) => ({
      formValues: {
        ...state.formValues,
        regions: state.formValues.regions.map((r) => (r.id === region.id ? region : r)),
      },
      isDirty: true,
    })),
}));
