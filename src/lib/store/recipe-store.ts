import { create } from 'zustand';

import type { Region, RegionConnection, RoadType, TaskType } from '../../types/recipe';
import type { UIModelLabel } from '../validator/model';
import { toAPILabel } from '../validator/model';
import type { RecipeResponse } from '../validator/recipe';

// API payload types
export interface TrainTypePayload {
  models: Array<{
    confidence: number;
    width_threshold: number;
    height_threshold: number;
    area_threshold?: number;
    color: string;
    label: string;
  }>;
  kind: 'train';
  type: 'trainDetection';
  frame: string;
  roi: [number, number, number, number]; // [x1, y1, x2, y2]
  model_id: number;
}

export interface IntersectionTypePayload {
  models: Array<{
    confidence: number;
    width_threshold: number;
    height_threshold: number;
    area_threshold?: number;
    color: string;
    label: string;
  }>;
  kind: 'intersection';
  type: 'trafficStatistics';
  subtype: string; // e.g., "cross"
  frame: string;
  polygons: Array<{
    id: string;
    name?: string;
    points: Array<{ x: number; y: number }>;
  }>;
  routes: Array<{
    from: string;
    to: string;
  }>;
  model_id: number;
}

// Recipe form values interface
export interface RecipeFormValues {
  // Basic info
  name: string;
  description: string;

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

  extractedFrame: null,

  extractedFrameFilename: '',

  extractedFrameTime: null,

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
  clearRegionsData: () => void;

  // Model configuration
  setModel: (modelId: string, modelName?: string) => void;

  // Edit mode
  loadRecipeForEdit: (recipeId: string) => void;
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

    console.log('=== Recipe Creation API Payload Generation ===');
    console.log('Form Values:', formValues);
    console.log('Model Config:', formValues.modelConfig);
    console.log('Model ID:', formValues.modelId);

    if (!formValues.modelConfig || !formValues.extractedFrame) {
      console.log('Missing required data - modelConfig or extractedFrame');
      return null;
    }

    // Prepare models array from modelConfig labels
    const models = formValues.modelConfig.labels
      .filter(label => label.enabled === true)
      .map((label) => {
        const apiLabel = toAPILabel(label);
        return {
          color: apiLabel.color,
          confidence: apiLabel.confidence,
          height_threshold: apiLabel.height_threshold,
          label: apiLabel.label,
          width_threshold: apiLabel.width_threshold,
          area_threshold: apiLabel.area_threshold,
        };
      });

    console.log('Prepared models array:', models);

    if (formValues.taskType === 'trainDetection') {
      // Train detection requires ROI
      if (!formValues.roi) {
        console.log('Missing ROI for train detection');
        return null;
      }

      const payload: TrainTypePayload = {
        frame: formValues.extractedFrame, // Pass the full extracted frame data
        kind: 'train',
        model_id: parseInt(formValues.modelId, 10),
        models,
        roi: [formValues.roi.x1, formValues.roi.y1, formValues.roi.x2, formValues.roi.y2],
        type: 'trainDetection',
      };

      console.log('Generated Train Detection Payload:', payload);
      return payload;
    } else if (formValues.taskType === 'trafficStatistics') {
      // Traffic statistics requires polygons and routes
      if (!formValues.regions || formValues.regions.length === 0) {
        console.log('No regions defined for traffic statistics');
        return null;
      }

      const payload: IntersectionTypePayload = {
        frame: formValues.extractedFrame, // Pass the full extracted frame data
        kind: 'intersection',
        model_id: parseInt(formValues.modelId, 10),
        models,
        polygons: formValues.regions.map((region) => ({
          id: region.id,
          name: region.name,
          points: region.points,
        })),
        routes:
          formValues.connections?.map((conn) => ({
            from: conn.sourceId,
            to: conn.destinationId,
          })) || [],
        subtype: formValues.roadType === 'crossroads' ? 'cross' : 
                 formValues.roadType === 'tJunction' ? 't' : 'general',
        type: 'trafficStatistics',
      };

      console.log('Generated Traffic Statistics Payload:', payload);
      return payload;
    }

    console.log('Unknown task type:', formValues.taskType);
    return null;
  },

  isDirty: false,

  isLoading: false,

  isLoadingEdit: false,
  isSaving: false,

  // Load recipe data for editing
  loadRecipeForEdit: (recipeId: string) => {
    // Set loading state
    set({ error: null, isLoadingEdit: true });

    // In production, this would fetch from API
    // For now, we'll use mock data or find from existing recipes
    const state = useRecipeStore.getState();
    const existingRecipe = state.recipes.find((r) => r.id === recipeId);

    // If not found in store, try to find in MOCK_RECIPES
    if (!existingRecipe) {
      // Import MOCK_RECIPES to find the recipe
      import('../../lib/queries/recipe')
        .then(({ MOCK_RECIPES }) => {
          const mockRecipe = MOCK_RECIPES.find((r) => r.id === recipeId);
          if (mockRecipe) {
            useRecipeStore.getState().addRecipe(mockRecipe);
            useRecipeStore.getState().loadRecipeForEdit(recipeId);
          } else {
            set({ error: 'Recipe not found', isLoadingEdit: false });
          }
        })
        .catch(() => {
          set({ error: 'Failed to load recipe', isLoadingEdit: false });
        });
      return;
    }

    if (existingRecipe) {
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
                  areaThreshold: label.areaThreshold || label.area_threshold || 0,
                  color: label.color,
                  confidence: label.confidence || 0.75,
                  enabled: label.enabled !== false,
                  heightThreshold: label.heightThreshold || label.height_threshold || 32,
                  id: label.id || `label_${index}`,
                  name: label.name,
                  widthThreshold: label.widthThreshold || label.width_threshold || 32,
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
    } else {
      set({ error: 'Recipe not found', isLoadingEdit: false });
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

  // Task type
  setTaskType: (taskType) =>
    set((state) => ({
      formValues: { ...state.formValues, taskType },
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
