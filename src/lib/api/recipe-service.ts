import type { IntersectionTypePayload, TrainTypePayload } from "../store/recipe-store";
import type { RecipeResponse } from "../validator/recipe";
import { api } from "./index";

export const recipeService = {
  
  
// Create recipe based on task type
async createRecipe(
    payload: TrainTypePayload | IntersectionTypePayload
  ): Promise<RecipeResponse> {
    console.log("Recipe creation API request body:", JSON.stringify(payload, null, 2));
    const response = await api.post("/api/recipes", payload);
    // Handle type -> taskType transition in response
    if (response.data && response.data.type && !response.data.taskType) {
      response.data.taskType = response.data.type;
      delete response.data.type;
    }
    return response.data;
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
    // Handle type -> taskType transition in response
    if (response.data && response.data.type && !response.data.taskType) {
      response.data.taskType = response.data.type;
      delete response.data.type;
    }
    return response.data;
  },

  
  

// Get all recipes
async getRecipes(): Promise<RecipeResponse[]> {
    const response = await api.get("/api/recipes");
    // Handle type -> taskType transition in response
    if (Array.isArray(response.data)) {
      response.data = response.data.map(recipe => {
        if (recipe.type && !recipe.taskType) {
          recipe.taskType = recipe.type;
          delete recipe.type;
        }
        return recipe;
      });
    }
    return response.data;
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

  
  
// Import recipe from file
async importRecipe(id: string, file: File): Promise<void> {
    const formData = new FormData();
    formData.append('file', file);

    await api.post(`/api/v1/recipes/${id}/import`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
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