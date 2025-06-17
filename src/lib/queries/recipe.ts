import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import type { RecipePaginationParams } from '../../types/pagination';
import { recipeService } from '../api/recipe-service';
import { useRecipeStore } from '../store/recipe-store';


// Define query keys for recipes
export const recipeKeys = {
  all: ['recipes'] as const,
  detail: (id: string) => [...recipeKeys.details(), id] as const,
  details: () => [...recipeKeys.all, 'detail'] as const,
  list: (filters: string) => [...recipeKeys.lists(), { filters }] as const,
  lists: () => [...recipeKeys.all, 'list'] as const,
  paginated: (params: RecipePaginationParams) => [...recipeKeys.all, 'paginated', params] as const,
};

// Get all recipes
export function useRecipes() {
  const setRecipes = useRecipeStore((state) => state.setRecipes);
  const setLoading = useRecipeStore((state) => state.setLoading);
  const setError = useRecipeStore((state) => state.setError);

  return useQuery({
    queryFn: async () => {
      setLoading(true);
      try {
        const result = await recipeService.getRecipes();

        // Sort recipes by createdAt date in descending order (newest first)
        const sortedRecipes = [...result].sort((a, b) => {
          const dateA = new Date(a.createdAt).getTime();
          const dateB = new Date(b.createdAt).getTime();
          return dateB - dateA; // Descending order (newest first)
        });

        setRecipes(sortedRecipes);
        setError(null);
        return sortedRecipes;
      } catch (error) {
        setError(error instanceof Error ? error.message : 'Failed to fetch recipes');
        throw error;
      } finally {
        setLoading(false);
      }
    },
    queryKey: recipeKeys.lists(),
    // Force refetch
    refetchOnMount: true,
    staleTime: 0,
  });
}

// Get paginated recipes
export function useRecipesPaginated(params: RecipePaginationParams = {}) {
  return useQuery({
    queryFn: async () => {
      const result = await recipeService.getRecipesPaginated(params);

      // Sort recipes by createdAt date in descending order (newest first)
      const sortedRecipes = [...result.results].sort((a, b) => {
        const dateA = new Date(a.createdAt).getTime();
        const dateB = new Date(b.createdAt).getTime();
        return dateB - dateA; // Descending order (newest first)
      });

      return {
        ...result,
        results: sortedRecipes,
      };
    },
    queryKey: recipeKeys.paginated(params),
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
}

// Get a single recipe by ID
export function useRecipe(id: string) {
  const updateRecipe = useRecipeStore((state) => state.updateRecipe);

  return useQuery({
    enabled: !!id,
    queryFn: async () => {
      if (!id) {
        return null;
      }

      try {
        const result = await recipeService.getRecipe(id);
        updateRecipe(id, result);
        return result;
      } catch (error) {
        throw error;
      }
    },
    queryKey: recipeKeys.detail(id),
    retry: (failureCount, error) => {
      // Don't retry if it's a 404
      if (error && typeof error === 'object' && 'status' in error && error.status === 404) {
        return false;
      }
      const shouldRetry = failureCount < 2;
      return shouldRetry;
    },
  });
}

// Create a new recipe
export function useCreateRecipe() {
  const queryClient = useQueryClient();
  const addRecipe = useRecipeStore((state) => state.addRecipe);
  const generateAPIPayload = useRecipeStore((state) => state.generateAPIPayload);

  return useMutation({
    mutationFn: async () => {

      // Generate the API payload from the store
      const payload = generateAPIPayload();

      if (!payload) {
        throw new Error(
          'Failed to generate API payload. Please ensure all required fields are filled.'
        );
      }


      return await recipeService.createRecipe(payload);
    },
    onSuccess: (data) => {
      // Add the new recipe to the store
      if (data && data.id) {
        addRecipe(data);
      }

      queryClient.invalidateQueries({
        queryKey: recipeKeys.lists(),
      });
    },
  });
}

// Delete a recipe
export function useDeleteRecipe() {
  const queryClient = useQueryClient();
  const removeRecipe = useRecipeStore((state) => state.removeRecipe);

  return useMutation({
    mutationFn: async (id: string) => {
      await recipeService.deleteRecipe(id);
      removeRecipe(id);
      return id;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: recipeKeys.lists(),
      });
    },
  });
}

// Upload a video file
export function useUploadVideo() {
  return useMutation({
    mutationFn: async () => {
      // In production, replace with actual API call using FormData
      // const formData = new FormData();
      // formData.append('file', file);
      // const { data } = await clients.v1.private.post('/videos', formData);
      // return data.videoId;

      // Using mock implementation for development
      // Simulate API call
      return new Promise<string>((resolve) => {
        setTimeout(() => {
          resolve(`video-${Date.now()}`);
        }, 1500);
      });
    },
  });
}

// Get recommended models for a specific task type
export function useRecommendedModels(taskType?: string) {
  return useQuery({
    enabled: !!taskType,
    queryFn: async () => {
      if (!taskType) return [];

      // TODO: Implement actual API call when backend is ready
      throw new Error('useRecommendedModels: API not implemented. Please connect to real backend.');
      
      // Example of future implementation:
      // const { data } = await clients.v1.private.get(`/models/recommended?taskType=${taskType}`);
      // return data.models;
    },
    queryKey: ['recommendedModels', taskType],
  });
}

// Hook for updating a recipe
export function useUpdateRecipe() {
  const queryClient = useQueryClient();
  const updateRecipe = useRecipeStore((state) => state.updateRecipe);

  return useMutation({
    mutationFn: async ({ id }: { id: string }) => {
      // Get the recipe store to generate the API payload
      const store = useRecipeStore.getState();
      const payload = store.generateAPIPayload();

      if (!payload) {
        throw new Error('Failed to generate update payload');
      }

      // For updates, we need to send the same format as create
      // The API expects the full payload, not partial updates
      return await recipeService.updateRecipe(id, payload);
    },
    onSuccess: (data, variables) => {
      // Update the recipe in the store
      updateRecipe(variables.id, data);

      // Invalidate queries
      queryClient.invalidateQueries({ queryKey: ['recipes'] });
      queryClient.invalidateQueries({ queryKey: ['recipe', variables.id] });
    },
  });
}

// Export recipe as JSON
export function useExportRecipe() {
  return useMutation({
    mutationFn: async (recipeId: string) => {
      // Use the actual API service
      const blob = await recipeService.exportRecipe(recipeId);
      return blob;
    },
    onSuccess: (blob, recipeId) => {
      // Create download link from blob
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `recipe-${recipeId}-${Date.now()}.json`;

      // Trigger download
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      // Clean up
      URL.revokeObjectURL(url);
    },
  });
}

// Import recipe from file (requires recipe ID)
export function useImportRecipe() {
  const queryClient = useQueryClient();
  const updateRecipe = useRecipeStore((state) => state.updateRecipe);

  return useMutation({
    mutationFn: async ({ recipeId, file }: { recipeId: string; file: File }) => {
      // Use the actual API service
      await recipeService.importRecipe(recipeId, file);
      const updatedRecipe = await recipeService.getRecipe(recipeId);
      return updatedRecipe;
    },
    onSuccess: (data) => {
      // Update the recipe in the store
      updateRecipe(data.id, data);

      // Invalidate queries
      queryClient.invalidateQueries({
        queryKey: recipeKeys.lists(),
      });
      queryClient.invalidateQueries({
        queryKey: recipeKeys.detail(data.id),
      });
    },
  });
}
