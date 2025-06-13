import type { Recipe } from '@/types/recipe';

import { parseAPIRecipeListToUI, parseAPIRecipeToUI } from "../recipe-parser";
import type { IntersectionTypePayload, TrainTypePayload } from "../store/recipe-store";
import { convertExtractedFrameToFile } from "../utils/image-utils";
import type { RecipeResponse, UpdateRecipeRequest } from "../validator/recipe";
import { apiRecipeSchema, updateRecipeRequestSchema } from "../validator/recipe";
import { api } from "./index";

export const recipeService = {
  
  
// Create recipe based on task type
async createRecipe(
    payload: TrainTypePayload | IntersectionTypePayload
  ): Promise<RecipeResponse> {
    const formData = new FormData();
    
    // Add common fields - updated to use recipe_kind from OpenAPI spec
    formData.append('recipe_kind', payload.recipe_kind || payload.kind);
    formData.append('modelops_id', payload.modelops_id.toString());
    
    // Add name field - required by API
    // Use description as name, or generate a default name
    const name = payload.description || `Recipe ${new Date().toISOString().split('T')[0]}`;
    formData.append('name', name);
    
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
    
    // Add train detection specific annotations field (if train) - updated for OpenAPI spec
    const recipeKind = payload.recipe_kind || payload.kind;
    if (recipeKind.startsWith('train_detection')) {
      const trainPayload = payload as TrainTypePayload;
      // Create annotations array as per OpenAPI spec
      const annotations = [{
        direction: trainPayload.direction,
        points: trainPayload.points,
      }];
      formData.append('annotations', JSON.stringify(annotations));
    }
    
    const response = await api.post("/recipes", formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    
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
        const axiosError = error as any;
        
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
        const axiosError = error as any;
        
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
async updateRecipe(id: string, payload: Partial<TrainTypePayload | IntersectionTypePayload>): Promise<RecipeResponse> {
    const updateData: UpdateRecipeRequest = {};
    
    // Add name if provided (from description in payload)
    if (payload.description !== undefined) {
      updateData.name = payload.description;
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
    
    // Handle annotations based on recipe type
    if (payload.kind === 'train') {
      const trainPayload = payload as TrainTypePayload;
      if (trainPayload.points && trainPayload.direction) {
        updateData.annotations = {
          points: trainPayload.points,
          direction: trainPayload.direction,
        };
      }
    } else if (payload.kind === 'intersection' && 'polygons' in payload) {
      const intersectionPayload = payload as IntersectionTypePayload;
      if (intersectionPayload.polygons && intersectionPayload.routes) {
        updateData.annotations = {
          regions: intersectionPayload.polygons.map(p => ({
            id: p.id,
            name: p.name || '',
            points: p.points,
          })),
          routes: intersectionPayload.routes,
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
      regions: recipe.regions,
      roadType: recipe.roadType,
      roi: recipe.roi,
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
};