import type { AxiosError } from 'axios';

import type { Recipe } from '@/types/recipe';

import { parseAPIRecipeListToUI, parseAPIRecipeToUI } from "../recipe-parser";
import type { TrafficStatisticsPayload, TrainDetectionPayload } from "../store/recipe-store";
import { convertExtractedFrameToFile } from "../utils/image-utils";
import type { RecipeResponse, UpdateRecipeRequest } from "../validator/recipe";
import { apiRecipeSchema, isTrafficStatisticsRecipe, isTrainDetectionRecipe, updateRecipeRequestSchema } from "../validator/recipe";
import { api } from "./index";

export const recipeService = {
  
  


// Helper method to convert Recipe type to RecipeResponse type
convertRecipeToRecipeResponse(recipe: Recipe): RecipeResponse {
    return {
      activeUsedTasksCount: recipe.activeUsedTasksCount || 0,
      classFilter: recipe.classFilter,
      confidenceThreshold: recipe.confidenceThreshold,
      connections: recipe.connections,
      createdAt: recipe.createdAt,
      createdBy: recipe.createdBy,
      description: recipe.description,
      enableTracking: recipe.enableTracking,
      extractedFrame: recipe.extractedFrame,
      extractedFrameTime: recipe.extractedFrameTime,
      id: recipe.id,
      inferenceStep: recipe.inferenceStep,
      // Convert modelConfig structure if it exists
      modelConfig: recipe.modelConfig ? {
        confidence: recipe.confidenceThreshold || 0.75,
        labels: recipe.modelConfig.labels?.map((label, index: number) => ({
          areaThreshold: label.area_threshold || 0,
          color: label.color,
          confidence: label.confidence || recipe.confidenceThreshold || 0.75,
          enabled: label.enabled !== false,
          heightThreshold: label.height_threshold || 0,
          id: label.id || `label_${index}`,
          name: label.name,
          widthThreshold: label.width_threshold || 0,
        })) || [],
        modelId: recipe.modelId,
      } : undefined,
      modelId: recipe.modelId,
      modelName: recipe.modelName,
      name: recipe.name,
      points: recipe.points,
      regions: recipe.regions,
      roadType: recipe.roadType,
      sampleFrame: recipe.sampleFrame,
      status: recipe.status,
      taskType: recipe.taskType,
      totalUsedTasksCount: recipe.totalUsedTasksCount || 0,
      trainDirections: recipe.trainDirections,
      updatedAt: recipe.updatedAt,
      videoId: recipe.videoId,
      videoName: recipe.videoName,
    };
  },


// Helper method to convert UI format to API format for train detection
convertUIToAPIFormat(uiRecipe: any): TrainDetectionPayload | TrafficStatisticsPayload {
    // Determine recipe type
    const isTrainDetection = uiRecipe.taskType?.startsWith('train_detection');
    
    if (isTrainDetection) {
      // Convert UI trainDirections to API direction format
      const direction = {
        left: uiRecipe.trainDirections?.upperbound === 'upward' ? 'up' : 'down',
        right: uiRecipe.trainDirections?.upperbound === 'upward' ? 'down' : 'up',
      };
      
      // Use points directly
      const points = uiRecipe.points || [];
      
      // Convert modelConfig to models array
      const models = uiRecipe.modelConfig?.labels
        ?.filter((label: any) => label.enabled === true)
        ?.map((label: any) => ({
          area_threshold: label.areaThreshold || 1024,
          color: label.color || '#FF6B6B',
          confidence: label.confidence || 0.75,
          height_threshold: label.heightThreshold || 32,
          label: label.name,
          width_threshold: label.widthThreshold || 32,
        })) || [];
      
      // Convert taskType to recipe_kind
      const recipe_kind = uiRecipe.taskType as any;
      
      return {
        description: uiRecipe.description || '',
        direction,
        frame: uiRecipe.extractedFrame,
        modelops_id: parseInt(uiRecipe.modelId, 10),
        models,
        name: uiRecipe.name,
        points,
        recipe_kind,
      } as TrainDetectionPayload;
    }
    
    // Handle traffic statistics conversion
    // ... (similar conversion for traffic statistics)
    
    throw new Error('Unsupported recipe type');
  },

  
  




// Create recipe based on task type
async createRecipe(
    payload: TrainDetectionPayload | TrafficStatisticsPayload
  ): Promise<RecipeResponse> {
    const formData = new FormData();
    
    // Add common fields - updated to use recipe_kind from OpenAPI spec
    formData.append('recipe_kind', payload.recipe_kind);
    formData.append('modelops_id', payload.modelops_id.toString());
    
    // Add name field - required by API
    if (!payload.name) {
      throw new Error('Recipe name is required');
    }
    formData.append('name', payload.name);
    
    // Add description if provided
    if (payload.description) {
      formData.append('description', payload.description);
    }
    
    // Add labels as JSON string array - matching OpenAPI spec format
    const labels = payload.models.map(model => ({
      area_threshold: model.area_threshold || (model.width_threshold * model.height_threshold),
      color: model.color,
      confidence: model.confidence,
      height_threshold: model.height_threshold,
      label: model.label,
      width_threshold: model.width_threshold,
    }));
    formData.append('labels', JSON.stringify(labels));
    
    // Add frame file - required field
    if (!payload.frame) {
      throw new Error('Frame is required for recipe creation');
    }
    
    const frameFile = await convertExtractedFrameToFile(payload.frame);
    if (!frameFile) {
      throw new Error('Failed to convert frame data to file');
    }
    formData.append('frame', frameFile, 'frame.jpg');
    
    // Add annotations based on recipe kind - updated for OpenAPI spec
    const recipeKind = payload.recipe_kind;
    if (isTrainDetectionRecipe(recipeKind)) {
      const trainPayload = payload as TrainDetectionPayload;
      // Create annotations object for train detection as per API spec
      const annotations = {
        direction: trainPayload.direction,
        points: trainPayload.points,
      };
      formData.append('annotations', JSON.stringify(annotations));
    } else if (isTrafficStatisticsRecipe(recipeKind)) {
      const trafficPayload = payload as TrafficStatisticsPayload;
      if (trafficPayload.polygons && trafficPayload.routes) {
        // Create annotations object for traffic statistics as per API spec
        const annotations = {
          regions: trafficPayload.polygons.map(p => ({
            id: p.id,
            name: p.name,
            points: p.points,
          })),
          routes: trafficPayload.routes,
        };
        formData.append('annotations', JSON.stringify(annotations));
      }
    }
    
    // Add params if provided
    if (payload.inference_step || payload.sub_type) {
      const params = {
        determination_method: payload.sub_type === 'cross' ? 'center' : 'bottom_center',
        frame_step: payload.inference_step || 5,
      };
      formData.append('params', JSON.stringify(params));
    }
    
    const response = await api.post("/recipes", formData);
    
    // Validate and parse the response
    const apiRecipe = apiRecipeSchema.parse(response.data);
    return parseAPIRecipeToUI(apiRecipe);
  },

  
  




// Delete recipe
async deleteRecipe(id: string): Promise<void> {
    await api.delete(`/recipes/${id}`);
  },

  
  



// Export recipe as JSON
async exportRecipe(id: string): Promise<Blob> {
    const response = await api.post(`/recipes/${id}/export`, null, {
      responseType: 'blob',
    });
    return response.data;
  },

  
  



// Get single recipe
async getRecipe(id: string): Promise<RecipeResponse> {
    // Check if we should use mock API
    if (import.meta.env.VITE_USE_MOCK_API === 'true') {
      const { MOCK_RECIPES } = await import('../queries/recipe');
      const mockRecipe = MOCK_RECIPES.find((r) => r.id === id);
      if (mockRecipe) {
        return this.convertRecipeToRecipeResponse(mockRecipe);
      }
      throw new Error(`Recipe with ID ${id} not found in mock data`);
    }

    try {
      // Convert string ID to number if it's a numeric string
      // This handles the case where the UI uses string IDs but the API expects numbers
      const apiId = /^\d+$/.test(id) ? parseInt(id, 10) : id;
      const url = `/recipes/${apiId}`;
      const response = await api.get(url);
      
      // Check if response.data exists and has the expected structure
      if (!response.data) {
        throw new Error('No data received from API');
      }
      
      const apiRecipe = apiRecipeSchema.parse(response.data);
      const uiRecipe = parseAPIRecipeToUI(apiRecipe);
      return uiRecipe;
    } catch (error) {
      // If axios error and 401 in development, fall back to mock data
      if (error && typeof error === 'object' && 'isAxiosError' in error && error.isAxiosError) {
        const axiosError = error as AxiosError;
        
        if (axiosError.response?.status === 401 && import.meta.env.DEV) {
          const { MOCK_RECIPES } = await import('../queries/recipe');
          const mockRecipe = MOCK_RECIPES.find((r) => r.id === id);
          if (mockRecipe) {
            return this.convertRecipeToRecipeResponse(mockRecipe);
          }
        }
      }
      
      throw error;
    }
  },

  
  



// Get all recipes
async getRecipes(): Promise<RecipeResponse[]> {
    // Check if we should use mock API
    if (import.meta.env.VITE_USE_MOCK_API === 'true') {
      const { MOCK_RECIPES } = await import('../queries/recipe');
      return MOCK_RECIPES.map(recipe => this.convertRecipeToRecipeResponse(recipe));
    }

    try {
      const response = await api.get("/recipes", {
        params: {
          page_size: 'all',
        },
      });
      const parsedRecipes = parseAPIRecipeListToUI(response.data);
      return parsedRecipes;
    } catch (error) {
      // If axios error and 401 in development, fall back to mock data
      if (error && typeof error === 'object' && 'isAxiosError' in error && error.isAxiosError) {
        const axiosError = error as AxiosError;
        
        if (axiosError.response?.status === 401 && import.meta.env.DEV) {
          const { MOCK_RECIPES } = await import('../queries/recipe');
          return MOCK_RECIPES.map(recipe => this.convertRecipeToRecipeResponse(recipe));
        }
      }
      
      // In development, fallback to mock data if API is not available
      if (import.meta.env.DEV) {
        const { MOCK_RECIPES } = await import('../queries/recipe');
        return MOCK_RECIPES.map(recipe => this.convertRecipeToRecipeResponse(recipe));
      }
      
      throw error;
    }
  },

  
  


// Get recommended models for task type
async getRecommendedModels(
    taskType: string
  ): Promise<Array<{ id: string; name: string; description: string }>> {
    const response = await api.get(`/models`, {
      params: { kind: taskType },
    });
    return response.data;
  },

  
  

// Update recipe - uses JSON format, not multipart
async updateRecipe(id: string, payload: Partial<TrainDetectionPayload | TrafficStatisticsPayload>): Promise<RecipeResponse> {
    const updateData: UpdateRecipeRequest = {};
    
    // Add name and description if provided
    if (payload.name) {
      updateData.name = payload.name;
    }
    if (payload.description) {
      updateData.description = payload.description;
    }
    
    // Convert labels to API format if provided
    if (payload.models) {
      updateData.labels = payload.models.map(model => ({
        area_threshold: model.area_threshold || (model.width_threshold * model.height_threshold),
        color: model.color,
        confidence: model.confidence,
        height_threshold: model.height_threshold,
        label: model.label,
        width_threshold: model.width_threshold,
        // Add categorize field if present
        ...(model.categorize && { categorize: model.categorize }),
      }));
    }
    
    // Handle annotations based on recipe_kind
    if (payload.recipe_kind && isTrainDetectionRecipe(payload.recipe_kind)) {
      const trainPayload = payload as TrainDetectionPayload;
      if (trainPayload.points && trainPayload.direction) {
        updateData.annotations = {
          direction: trainPayload.direction,
          points: trainPayload.points,
        };
      }
    } else if (payload.recipe_kind && isTrafficStatisticsRecipe(payload.recipe_kind) && 'polygons' in payload) {
      const trafficPayload = payload as TrafficStatisticsPayload;
      if (trafficPayload.polygons && trafficPayload.routes) {
        updateData.annotations = {
          regions: trafficPayload.polygons.map(p => ({
            id: p.id,
            name: p.name || '',
            points: p.points,
          })),
          routes: trafficPayload.routes,
        };
      }
    }
    
    // Add params if needed (frame_step, determination_method)
    // TODO: Add params support when UI supports it
    
    // Validate the update data against the schema
    const validatedData = updateRecipeRequestSchema.parse(updateData);
    
    const response = await api.patch(`/recipes/${id}`, validatedData, {
      headers: {
        'Content-Type': 'application/json',
      },
    });
    
    const apiRecipe = apiRecipeSchema.parse(response.data);
    return parseAPIRecipeToUI(apiRecipe);
  },

  
  // Upload video
async uploadVideo(file: File): Promise<{ id: string; url: string }> {
    const formData = new FormData();
    formData.append("video", file);

    const response = await api.post("/videos/upload", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });

    return response.data;
  },
};