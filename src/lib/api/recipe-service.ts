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
    
    // Add common fields
    formData.append('kind', payload.kind);
    formData.append('modelops_id', payload.modelops_id.toString());
    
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
    
    // Add type-specific fields
    if (payload.kind === 'train') {
      const trainPayload = payload as TrainTypePayload;
      // Points should be JSON string array format
      formData.append('points', JSON.stringify(trainPayload.points));
      // Direction should be JSON string object format
      formData.append('direction', JSON.stringify(trainPayload.direction));
      // Add subtype for train detection
      if (trainPayload.subtype) {
        formData.append('sub_type', trainPayload.subtype);
      }
    } else if (payload.kind === 'intersection') {
      const intersectionPayload = payload as IntersectionTypePayload;
      formData.append('sub_type', intersectionPayload.subtype);
      
      // Prepare polygons with routes - as JSON string
      const polygonsData = {
        polygons: intersectionPayload.polygons,
        routes: intersectionPayload.routes,
      };
      formData.append('polygons', JSON.stringify(polygonsData));
    }
    
    // Add description if provided
    if (payload.description) {
      formData.append('description', payload.description);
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
    const response = await api.get(`/recipes/${id}`);
    const apiRecipe = apiRecipeSchema.parse(response.data);
    return parseAPIRecipeToUI(apiRecipe);
  },

  
  

// Get all recipes
async getRecipes(): Promise<RecipeResponse[]> {
    const response = await api.get("/recipes", {
      params: {
        page_size: 'all',
      },
    });
    return parseAPIRecipeListToUI(response.data);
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
    
    // Add model ID if provided
    if (payload.modelops_id !== undefined) {
      updateData.modelops_id = payload.modelops_id;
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
      }));
    }
    
    // Handle train-specific fields
    if (payload.kind === 'train') {
      const trainPayload = payload as TrainTypePayload;
      if (trainPayload.points) {
        updateData.points = trainPayload.points;
      }
      if (trainPayload.direction) {
        updateData.direction = trainPayload.direction;
      }
    }
    
    // Handle intersection-specific fields
    if (payload.kind === 'intersection' && 'polygons' in payload) {
      // Note: According to OpenAPI spec, updating sub_type may cause error if changing from train
      if (payload.subtype && ['cross', 't', 'general'].includes(payload.subtype)) {
        updateData.sub_type = payload.subtype as 'cross' | 't' | 'general';
      }
      
      if (payload.polygons) {
        updateData.polygons = {
          polygons: payload.polygons.map(p => ({
            ...p,
            name: p.name || '' // Ensure name is always a string
          })),
          routes: payload.routes || []
        };
      }
    }
    
    // Add description if provided
    if (payload.description !== undefined) {
      updateData.description = payload.description;
    }
    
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