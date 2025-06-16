import type { AxiosError } from 'axios';

import type { Recipe } from '@/types/recipe';

import type { PaginatedResponse, RecipePaginationParams } from '../../types/pagination';
import { parseAPIRecipeListToUI, parseAPIRecipeToUI } from "../recipe-parser";
import type { TrafficStatisticsPayload, TrainDetectionPayload } from "../store/recipe-store";
import { formatAPIError, logAPIError } from "../utils/error-formatter";
import { convertExtractedFrameToFile } from "../utils/image-utils";
import type { Point,RecipeResponse } from "../validator/recipe";
import { apiRecipeSchema, isTrafficStatisticsRecipe, isTrainDetectionRecipe, RecipeKind } from "../validator/recipe";
import { api } from "./index";

// Type for points that can be either object format or array format from API
type ApiPoint = Point | [number, number];

// Type for region from API response
type ApiRegion = {
  id: string;
  name: string;
  points?: ApiPoint[];
};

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
convertUIToAPIFormat(uiRecipe: RecipeResponse): TrainDetectionPayload | TrafficStatisticsPayload {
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
        ?.filter((label) => label.enabled === true)
        ?.map((label) => ({
          area_threshold: label.areaThreshold || 1024,
          color: label.color || '#FF6B6B',
          confidence: label.confidence || 0.75,
          height_threshold: label.heightThreshold || 32,
          label: label.name,
          width_threshold: label.widthThreshold || 32,
        })) || [];
      
      // Convert taskType to recipe_kind
      const recipe_kind = uiRecipe.taskType as RecipeKind;
      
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
    try {
      // Log the payload for debugging
      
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
        // Include categorize field if present (for special vehicles)
        ...(model.categorize && { categorize: model.categorize }),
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
          points: trainPayload.points.map(point => {
            // Handle both object and array formats
            if (Array.isArray(point)) {
              return { x: Math.round(point[0] || 0), y: Math.round(point[1] || 0) };
            }
            return {
              x: Math.round(point.x || 0),
              y: Math.round(point.y || 0)
            };
          }),
          // Include color if available in the payload
          ...(trainPayload.color && { color: trainPayload.color }),
        };
        formData.append('annotations', JSON.stringify(annotations));
      } else if (isTrafficStatisticsRecipe(recipeKind)) {
        const trafficPayload = payload as TrafficStatisticsPayload;
        // Only add annotations if we have polygons or routes
        if (trafficPayload.polygons && trafficPayload.polygons.length > 0) {
          // Filter out regions without points and remove duplicates
          const validRegions = trafficPayload.polygons
            .filter(p => p.points && p.points.length > 0)
            .reduce((acc, region) => {
              // Remove duplicates by ID - keep the one with points
              const existing = acc.find(r => r.id === region.id);
              if (!existing || (existing.points.length === 0 && region.points.length > 0)) {
                return [...acc.filter(r => r.id !== region.id), region];
              }
              return acc;
            }, [] as typeof trafficPayload.polygons);

          const annotations = {
            regions: validRegions.map(p => ({
              id: p.id,
              name: p.name || '', // Ensure name is always a string
              points: p.points.map(point => {
                // Handle both object and array formats
                if (Array.isArray(point)) {
                  return { x: Math.round(point[0] || 0), y: Math.round(point[1] || 0) };
                }
                return {
                  x: Math.round(point.x || 0), // Round to integer
                  y: Math.round(point.y || 0)  // Round to integer
                };
              }),
              ...(p.color && { color: p.color }),
            })),
            routes: trafficPayload.routes || [],
          };
          formData.append('annotations', JSON.stringify(annotations));
        } else {
          // For straight road without regions/routes, don't send annotations
        }
      }
      
      // Add params based on recipe kind
      const params: { frame_step: number; determination_method?: string } = {
        frame_step: payload.inference_step || 5,
      };
      
      // Set determination_method based on recipe_kind
      if (isTrafficStatisticsRecipe(recipeKind)) {
        if (recipeKind.includes('intersection')) {
          params.determination_method = 'center';
        } else {
          params.determination_method = 'bottom_center';
        }
      }
      
      formData.append('params', JSON.stringify(params));
      
      // Log FormData contents for debugging
      
      const response = await api.post("/recipes", formData);
      
      // Transform response if needed to fix annotations format
      const transformedResponse = { ...response.data };
      if (transformedResponse.annotations && typeof transformedResponse.annotations === 'object') {
        // For traffic statistics annotations
        if (transformedResponse.annotations.regions && Array.isArray(transformedResponse.annotations.regions)) {
          transformedResponse.annotations.regions = transformedResponse.annotations.regions.map((region: ApiRegion) => ({
            ...region,
            points: region.points ? region.points.map((point: ApiPoint) => 
              Array.isArray(point) ? { x: point[0], y: point[1] } : point
            ) : []
          }));
        }
        // For train detection annotations
        if (transformedResponse.annotations.points && Array.isArray(transformedResponse.annotations.points)) {
          transformedResponse.annotations.points = transformedResponse.annotations.points.map((point: ApiPoint) =>
            Array.isArray(point) ? { x: point[0], y: point[1] } : point
          );
        }
      }
      
      // Validate and parse the response
      const apiRecipe = apiRecipeSchema.parse(transformedResponse);
      return parseAPIRecipeToUI(apiRecipe);
    } catch (error) {
      logAPIError('Create Recipe', error, { payload });
      
      // Re-throw with formatted error
      const formatted = formatAPIError(error);
      throw new Error(formatted.details ? 
        `${formatted.message}\n${formatted.details.join('\n')}` : 
        formatted.message
      );
    }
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

  // Get paginated recipes
  async getRecipesPaginated(params: RecipePaginationParams = {}): Promise<PaginatedResponse<RecipeResponse>> {
    try {
      const response = await api.get("/recipes", { params });
      
      // Handle both paginated and non-paginated responses
      if (response.data.results) {
        // Paginated response
        const parsedRecipes = parseAPIRecipeListToUI(response.data.results);
        return {
          count: response.data.count,
          next: response.data.next,
          previous: response.data.previous,
          results: parsedRecipes,
        };
      } else {
        // Non-paginated response (fallback)
        const parsedRecipes = parseAPIRecipeListToUI(response.data);
        return {
          count: parsedRecipes.length,
          next: null,
          previous: null,
          results: parsedRecipes,
        };
      }
    } catch (error) {
      // If axios error and 401 in development, fall back to mock data
      if (error && typeof error === 'object' && 'isAxiosError' in error && error.isAxiosError) {
        const axiosError = error as AxiosError;
        
        if (axiosError.response?.status === 401 && import.meta.env.DEV) {
          const { MOCK_RECIPES } = await import('../queries/recipe');
          const recipes = MOCK_RECIPES.map(recipe => this.convertRecipeToRecipeResponse(recipe));
          
          // Apply client-side filtering for mock data
          let filteredRecipes = recipes;
          
          if (params.name) {
            filteredRecipes = recipes.filter(recipe => 
              recipe.name.toLowerCase().includes(params.name!.toLowerCase())
            );
          }
          
          if (params.recipe_kind) {
            filteredRecipes = filteredRecipes.filter(recipe => 
              recipe.taskType === params.recipe_kind
            );
          }
          
          // Apply pagination for mock data
          const page = parseInt(params.page || '1', 10);
          const pageSize = params.page_size === 'all' ? filteredRecipes.length : parseInt(params.page_size || '10', 10);
          const startIndex = (page - 1) * pageSize;
          const endIndex = params.page_size === 'all' ? filteredRecipes.length : startIndex + pageSize;
          const paginatedRecipes = filteredRecipes.slice(startIndex, endIndex);
          
          return {
            count: filteredRecipes.length,
            next: endIndex < filteredRecipes.length ? `page=${page + 1}` : null,
            previous: page > 1 ? `page=${page - 1}` : null,
            results: paginatedRecipes,
          };
        }
      }
      
      // In development, fallback to mock data if API is not available
      if (import.meta.env.DEV) {
        const { MOCK_RECIPES } = await import('../queries/recipe');
        const recipes = MOCK_RECIPES.map(recipe => this.convertRecipeToRecipeResponse(recipe));
        
        // Apply client-side filtering for mock data
        let filteredRecipes = recipes;
        
        if (params.name) {
          filteredRecipes = recipes.filter(recipe => 
            recipe.name.toLowerCase().includes(params.name!.toLowerCase())
          );
        }
        
        if (params.recipe_kind) {
          filteredRecipes = filteredRecipes.filter(recipe => 
            recipe.taskType === params.recipe_kind
          );
        }
        
        // Apply pagination for mock data
        const page = parseInt(params.page || '1', 10);
        const pageSize = params.page_size === 'all' ? filteredRecipes.length : parseInt(params.page_size || '10', 10);
        const startIndex = (page - 1) * pageSize;
        const endIndex = params.page_size === 'all' ? filteredRecipes.length : startIndex + pageSize;
        const paginatedRecipes = filteredRecipes.slice(startIndex, endIndex);
        
        return {
          count: filteredRecipes.length,
          next: endIndex < filteredRecipes.length ? `page=${page + 1}` : null,
          previous: page > 1 ? `page=${page - 1}` : null,
          results: paginatedRecipes,
        };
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

  
  

// Update recipe - uses FormData format, same as create
async updateRecipe(id: string, payload: Partial<TrainDetectionPayload | TrafficStatisticsPayload>): Promise<RecipeResponse> {
    try {
      
      const formData = new FormData();
      
      // Add recipe_kind - required for update
      if (payload.recipe_kind) {
        formData.append('recipe_kind', payload.recipe_kind);
      }
      
      // Add name and description if provided
      if (payload.name) {
        formData.append('name', payload.name);
      }
      if (payload.description !== undefined) {
        formData.append('description', payload.description);
      }
      
      // Add modelops_id if provided
      if (payload.modelops_id) {
        formData.append('modelops_id', payload.modelops_id.toString());
      }
      
      // Add labels as JSON string array - same format as create
      if (payload.models) {
        const labels = payload.models.map(model => ({
          area_threshold: model.area_threshold || (model.width_threshold * model.height_threshold),
          color: model.color,
          confidence: model.confidence,
          height_threshold: model.height_threshold,
          label: model.label,
          width_threshold: model.width_threshold,
          // Include categorize field if present
          ...(model.categorize && { categorize: model.categorize }),
        }));
        formData.append('labels', JSON.stringify(labels));
      }
      
      // Add frame if provided (for updates with new frame)
      if (payload.frame && payload.frame.startsWith('data:')) {
        const frameFile = await convertExtractedFrameToFile(payload.frame);
        if (frameFile) {
          formData.append('frame', frameFile, 'frame.jpg');
        }
      }
      
      // Add annotations based on recipe kind - same logic as create
      const recipeKind = payload.recipe_kind;
      if (recipeKind && isTrainDetectionRecipe(recipeKind)) {
        const trainPayload = payload as TrainDetectionPayload;
        if (trainPayload.points && trainPayload.direction) {
          const annotations = {
            direction: trainPayload.direction,
            points: trainPayload.points.map(point => {
              // Handle both object and array formats
              if (Array.isArray(point)) {
                  return { x: Math.round(point[0] || 0), y: Math.round(point[1] || 0) };
              }
              return {
                x: Math.round(point.x || 0),
                y: Math.round(point.y || 0)
              };
            }),
            // Include color if available in the payload
            ...(trainPayload.color && { color: trainPayload.color }),
          };
          formData.append('annotations', JSON.stringify(annotations));
        }
      } else if (recipeKind && isTrafficStatisticsRecipe(recipeKind)) {
        const trafficPayload = payload as TrafficStatisticsPayload;
        if (trafficPayload.polygons && trafficPayload.polygons.length > 0) {
          // Filter out regions without points and remove duplicates
          const validRegions = trafficPayload.polygons
            .filter(p => p.points && p.points.length > 0)
            .reduce((acc, region) => {
              // Remove duplicates by ID - keep the one with points
              const existing = acc.find(r => r.id === region.id);
              if (!existing || (existing.points.length === 0 && region.points.length > 0)) {
                return [...acc.filter(r => r.id !== region.id), region];
              }
              return acc;
            }, [] as typeof trafficPayload.polygons);

          const annotations = {
            regions: validRegions.map(p => ({
              id: p.id,
              name: p.name || '', // Ensure name is always a string
              points: p.points.map(point => {
                // Handle both object and array formats
                if (Array.isArray(point)) {
                  return { x: Math.round(point[0] || 0), y: Math.round(point[1] || 0) };
                }
                return {
                  x: Math.round(point.x || 0), // Round to integer
                  y: Math.round(point.y || 0)  // Round to integer
                };
              }),
              ...(p.color && { color: p.color }),
            })),
            routes: trafficPayload.routes || [],
          };
          formData.append('annotations', JSON.stringify(annotations));
        }
      }
      
      // Add params if provided
      if (payload.inference_step) {
        const params: { frame_step: number; determination_method?: string } = {
          frame_step: payload.inference_step,
        };
        
        // Set determination_method based on recipe_kind
        if (recipeKind && isTrafficStatisticsRecipe(recipeKind)) {
          if (recipeKind.includes('intersection')) {
            params.determination_method = 'center';
          } else {
            params.determination_method = 'bottom_center';
          }
        }
        
        formData.append('params', JSON.stringify(params));
      }
      
      // Log FormData contents for debugging
      
      const response = await api.patch(`/recipes/${id}`, formData);
      
      // Transform response if needed to fix annotations format
      const transformedResponse = { ...response.data };
      if (transformedResponse.annotations && typeof transformedResponse.annotations === 'object') {
        // For traffic statistics annotations
        if (transformedResponse.annotations.regions && Array.isArray(transformedResponse.annotations.regions)) {
          transformedResponse.annotations.regions = transformedResponse.annotations.regions.map((region: ApiRegion) => ({
            ...region,
            points: region.points ? region.points.map((point: ApiPoint) => 
              Array.isArray(point) ? { x: point[0], y: point[1] } : point
            ) : []
          }));
        }
        // For train detection annotations
        if (transformedResponse.annotations.points && Array.isArray(transformedResponse.annotations.points)) {
          transformedResponse.annotations.points = transformedResponse.annotations.points.map((point: ApiPoint) =>
            Array.isArray(point) ? { x: point[0], y: point[1] } : point
          );
        }
      }
      
      // Validate and parse the response
      const apiRecipe = apiRecipeSchema.parse(transformedResponse);
      return parseAPIRecipeToUI(apiRecipe);
    } catch (error) {
      logAPIError('Update Recipe', error, { id, payload });
      
      // Re-throw with formatted error
      const formatted = formatAPIError(error);
      throw new Error(formatted.details ? 
        `${formatted.message}\n${formatted.details.join('\n')}` : 
        formatted.message
      );
    }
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