import { parseAPIRecipeListToUI, parseAPIRecipeToUI } from "../recipe-parser";
import type { IntersectionTypePayload, TrainTypePayload } from "../store/recipe-store";
import { convertExtractedFrameToFile } from "../utils/image-utils";
import type { APIRecipeResponse, RecipeResponse } from "../validator/recipe";
import { apiRecipeSchema } from "../validator/recipe";
import { api } from "./index";

export const recipeService = {
  
  
// Create recipe based on task type
async createRecipe(
    payload: TrainTypePayload | IntersectionTypePayload
  ): Promise<RecipeResponse> {
    const formData = new FormData();
    
    // Add common fields
    formData.append('kind', payload.kind);
    formData.append('modelops_id', payload.model_id.toString());
    
    // Add labels as JSON string
    const labels = payload.models.map(model => ({
      area_threshold: model.area_threshold || (model.width_threshold * model.height_threshold),
      color: model.color,
      confidence: model.confidence,
      height_threshold: model.height_threshold,
      label: model.label,
      width_threshold: model.width_threshold,
    }));
    formData.append('labels', JSON.stringify(labels));
    
    // Add frame file
    if (payload.frame) {
      // The frame should be the extracted frame data from the store
      const frameFile = await convertExtractedFrameToFile(payload.frame);
      if (frameFile) {
        formData.append('frame', frameFile);
      } else {
        // Fallback: create a placeholder file if conversion fails
        const placeholderFile = new File(["placeholder"], 'frame.jpg', { type: 'image/jpeg' });
        formData.append('frame', placeholderFile);
      }
    }
    
    // Add type-specific fields
    if (payload.kind === 'train') {
      const trainPayload = payload as TrainTypePayload;
      formData.append('roi', JSON.stringify(trainPayload.roi));
    } else if (payload.kind === 'intersection') {
      const intersectionPayload = payload as IntersectionTypePayload;
      formData.append('sub_type', intersectionPayload.subtype);
      
      // Prepare polygons with routes
      const polygonsData = {
        polygons: intersectionPayload.polygons,
        routes: intersectionPayload.routes,
      };
      formData.append('polygons', JSON.stringify(polygonsData));
    }
    
    const response = await api.post("/api/recipes", formData, {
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
    await api.delete(`/api/recipes/${id}`);
  },

  
  


// Export recipe as JSON
async exportRecipe(id: string): Promise<Blob> {
    const response = await api.post(`/api/v1/recipes/${id}/export`, null, {
      responseType: 'blob',
    });
    return response.data;
  },

  
  

// Get single recipe
async getRecipe(id: string): Promise<RecipeResponse> {
    const response = await api.get(`/api/recipes/${id}`);
    const apiRecipe = apiRecipeSchema.parse(response.data);
    return parseAPIRecipeToUI(apiRecipe);
  },

  
  

// Get all recipes
async getRecipes(): Promise<RecipeResponse[]> {
    const response = await api.get("/api/recipes", {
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
    const response = await api.get(`/api/models/recommended`, {
      params: { taskType },
    });
    return response.data;
  },

  
  
// Update recipe
async updateRecipe(id: string, updates: Partial<APIRecipeResponse>): Promise<RecipeResponse> {
    const response = await api.patch(`/api/recipes/${id}`, updates);
    const apiRecipe = apiRecipeSchema.parse(response.data);
    return parseAPIRecipeToUI(apiRecipe);
  },

  
  // Upload video
async uploadVideo(file: File): Promise<{ id: string; url: string }> {
    const formData = new FormData();
    formData.append("video", file);

    const response = await api.post("/api/videos/upload", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });

    return response.data;
  },
};