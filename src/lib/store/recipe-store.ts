import { create } from 'zustand';

import type { Region, RegionConnection, RoadType, TaskType } from '../../types/recipe';
import { getBaseTaskType } from '../constants/task-types';
import type { UIModelLabel } from '../validator/model';
import { toAPILabel } from '../validator/model';
import type { RecipeResponse } from '../validator/recipe';

// API payload types - updated for OpenAPI spec
export interface TrainTypePayload {
  models: Array<{
    confidence: number;
    width_threshold: number;
    height_threshold: number;
    area_threshold?: number;
    color: string;
    label: string;
    categorize?: string;
  }>;
  recipe_kind: string; // Updated to match OpenAPI spec (train_detection_*)
  kind: 'train'; // Legacy field for backward compatibility
  type: 'trainDetection';
  subtype?: string; // 'tra', 'thsr', 'metro'
  frame?: string;
  points: Array<{ x: number; y: number }>;
  direction: {
    left: 'up' | 'down';
    right: 'up' | 'down';
  };
  modelops_id: number;
  description?: string;
}

export interface IntersectionTypePayload {
  models: Array<{
    confidence: number;
    width_threshold: number;
    height_threshold: number;
    area_threshold?: number;
    color: string;
    label: string;
    categorize?: string;
  }>;
  recipe_kind: string; // Updated to match OpenAPI spec (traffic_statistics_*)
  kind: 'intersection'; // Legacy field for backward compatibility
  type: 'trafficStatistics';
  subtype: string; // e.g., "cross"
  frame?: string;
  polygons: Array<{
    id: string;
    name?: string;
    points: Array<{ x: number; y: number }>;
  }>;
  routes: Array<{
    from: string;
    to: string;
  }>;
  modelops_id: number;
  description?: string;
}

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
  extractedFrame?: string | null;
  extractedFrameTime?: number | null;
  extractedFrameFilename?: string; // For API payload

  // Regions
  regions: Region[];
  connections?: RegionConnection[];

  // ROI for train detection (bounding box)
  roi?: {
    x1: number;
    y1: number;
    x2: number;
    y2: number;
  };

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

// Initial form state
const initialFormState: RecipeFormValues = {
  classFilter: ['car', 'truck', 'bus', 'person'],

  confidenceThreshold: 0.5,

  connections: [] as RegionConnection[],

  description: '',

  // Detection point - default to bottom-center for traffic statistics, center for train
  detectionPoint: 'bottom-center' as const,

  extractedFrame: null,

  extractedFrameFilename: '',

  extractedFrameTime: null,

  // Frame frequency - default to 5 seconds
  frameFrequency: 5,

  inferenceStep: 3,

  modelConfig: undefined,

  // Model config
  modelId: '',

  modelName: '',

  // Basic info
  name: '',

  // Regions
  regions: [] as Region[],

  roadType: undefined,

  // ROI for train detection
  roi: undefined,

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
  setExtractedFrame: (frame: string | null, time: number | null, filename?: string) => void;
  clearVideoData: () => void;

  // Regions
  addRegion: (region: Region) => void;
  updateRegion: (region: Region) => void;
  deleteRegion: (regionId: string) => void;
  updateConnections: (connections: RegionConnection[]) => void;
  setROI: (roi: RecipeFormValues['roi']) => void;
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
    set((state) => ({
      formValues: {
        ...state.formValues,
        classFilter: ['car', 'truck', 'bus', 'person'],
        confidenceThreshold: 0.5,
        frameFrequency: 5,
        inferenceStep: 3,
        modelConfig: undefined,
        modelId: '',
        modelName: '',
      },
      stepCompleted: {
        ...state.stepCompleted,
        step2: false,
      },
    })),

  clearRegionsData: () =>
    set((state) => ({
      formValues: {
        ...state.formValues,
        connections: [],
        regions: [],
        roi: undefined,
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
        extractedFrame: null,
        extractedFrameFilename: '',
        extractedFrameTime: null,
        videoFile: null,
        videoId: '',
        videoName: '',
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
          ) || [],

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
        };
      });

    // Get base task type (traffic_statistics or train_detection)
    const baseTaskType = getBaseTaskType(formValues.taskType);

    if (baseTaskType === 'train_detection') {
      // Train detection requires ROI
      if (!formValues.roi) {
        return null;
      }

      const shouldIncludeFrame =
        formValues.extractedFrame &&
        (formValues.extractedFrame.startsWith('data:') ||
          (typeof formValues.extractedFrame === 'string' &&
            formValues.extractedFrame.includes('imageDataUrl')));

      // Convert ROI to polygon points
      const points: Array<{ x: number; y: number }> = [
        { x: Math.round(formValues.roi.x1), y: Math.round(formValues.roi.y1) },
        { x: Math.round(formValues.roi.x2), y: Math.round(formValues.roi.y1) },
        { x: Math.round(formValues.roi.x2), y: Math.round(formValues.roi.y2) },
        { x: Math.round(formValues.roi.x1), y: Math.round(formValues.roi.y2) },
      ];

      // Map train directions from UI to API format
      // UI: upperbound/lowerbound with values 'upward'/'downward'
      // API: left/right with values 'up'/'down'
      // Rule: When left is upward, right is downward (and vice versa)
      const direction: TrainTypePayload['direction'] = {
        left: formValues.trainDirections?.upperbound === 'upward' ? 'up' : 'down',
        right: formValues.trainDirections?.upperbound === 'upward' ? 'down' : 'up',
      };

      // Determine train subtype from task type
      const subtype = formValues.taskType.includes('tra') ? 'tra' 
        : formValues.taskType.includes('thsr') ? 'thsr'
        : formValues.taskType.includes('metro') ? 'metro'
        : 'tra'; // default

      const payload: TrainTypePayload = {
        ...(shouldIncludeFrame && { frame: formValues.extractedFrame }),
        direction,
        // Use actual task type for OpenAPI spec
kind: 'train', 
        // Legacy field for backward compatibility
modelops_id: modelId, 
        models,
        points,
        recipe_kind: formValues.taskType,
        subtype,
        type: 'trainDetection',
        // Send both name and description fields
        ...(formValues.name && { name: formValues.name }),
        ...(formValues.description && { description: formValues.description }),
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

      const payload: IntersectionTypePayload = {
        ...(shouldIncludeFrame && { frame: formValues.extractedFrame }),
        // Use actual task type for OpenAPI spec
kind: 'intersection', 
        // Legacy field for backward compatibility
modelops_id: modelId, 
        models,
        polygons: formValues.regions.map((region) => ({
          id: region.id,
          name: region.name,
          points: region.points,
        })),
        recipe_kind: formValues.taskType,
        routes:
          formValues.connections?.map((conn) => ({
            from: conn.sourceId,
            to: conn.destinationId,
          })) || [],
        // Extract road type from combined task type
        subtype: (() => {
          if (formValues.taskType.includes('intersection')) return 'cross';
          if (formValues.taskType.includes('t_junction')) return 't';
          return 'general'; // straight road
        })(),
        type: 'trafficStatistics',
        // Send both name and description fields
        ...(formValues.name && { name: formValues.name }),
        ...(formValues.description && { description: formValues.description }),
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
      // Handle frameImageUrl for demo recipes
      let extractedFrameData = null;
      const existingRecipeWithFrame = existingRecipe as RecipeResponse & { frameImageUrl?: string };
      if (existingRecipeWithFrame.frameImageUrl) {
        // Use the frameImageUrl as the extracted frame
        extractedFrameData = JSON.stringify({
          filename: 'frame_capture.jpg',
          frameTime: 0,
          imageDataUrl: existingRecipeWithFrame.frameImageUrl,
          objects: [],
          timestamp: 0,
        });
      } else if (existingRecipe.extractedFrame) {
        extractedFrameData = JSON.stringify({
          filename: 'frame_capture.jpg',
          imageDataUrl: existingRecipe.extractedFrame,
          timestamp: existingRecipe.extractedFrameTime || 0,
        });
      }

      // Convert API response back to form values, using actual recipe data
      set({
        activeStep: 0,
        formValues: {
          classFilter: existingRecipe.classFilter || [],

          // Load the saved model config with labels
          // Detection settings
          confidenceThreshold: existingRecipe.confidenceThreshold || 0.7,

          connections: existingRecipe.connections || [],

          description: existingRecipe.description || '',

          extractedFrame: extractedFrameData,

          extractedFrameFilename: existingRecipe.extractedFrame ? 'frame_capture.jpg' : '',

          extractedFrameTime: existingRecipe.extractedFrameTime || null,

          inferenceStep: existingRecipe.inferenceStep || 5,

          modelConfig: existingRecipe.modelConfig
            ? {
                confidence: existingRecipe.confidenceThreshold || 0.5,
                labels: existingRecipe.modelConfig.labels.map((label, index) => ({
                  areaThreshold: label.areaThreshold || 0,
                  color: label.color,
                  confidence: label.confidence || 0.75,
                  enabled: label.enabled !== false,
                  heightThreshold: label.heightThreshold || 32,
                  id: label.id || `label_${index}`,
                  name: label.name,
                  widthThreshold: label.widthThreshold || 32,
                })),
                modelId: existingRecipe.modelId,
              }
            : undefined,

          // Model configuration - Load the full model config including labels
          modelId: existingRecipe.modelId,

          modelName: existingRecipe.modelName || '',

          // Basic info
          name: existingRecipe.name,

          // Regions and connections
          regions: existingRecipe.regions || [],

          roadType: existingRecipe.roadType,

          roi: existingRecipe.roi,

          // Other fields
          sceneType: '',

          taskType: existingRecipe.taskType as TaskType,

          videoFile: null,

          // Video data
          videoId: existingRecipe.videoId || '',
          videoName: existingRecipe.videoName || 'Demo Video',
        },
        isDirty: false,
        isLoadingEdit: false,
        stepCompleted: {
          step0: true, // Task type already selected
          step1: true, // Regions configured
          step2: true, // Model configured
        },
      });
    } catch (error) {
      console.error('Failed to load recipe:', error);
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

  setModelConfig: (config) =>
    set((state) => ({
      formValues: {
        ...state.formValues,
        modelConfig: config,
      },
      isDirty: true,
    })),

  setROI: (roi) =>
    set((state) => ({
      formValues: {
        ...state.formValues,
        roi,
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
    set((state) => ({
      formValues: { ...state.formValues, taskType },
      isDirty: true,
    })),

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
