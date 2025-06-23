import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import type { RecipePaginationParams } from '../../types/pagination';
import { recipeService } from '../api/recipe-service';
import { handleError } from '../errors/error-handler';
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
        const standardError = handleError(error, {
          action: 'fetch',
          resource: 'recipes',
        });
        setError(standardError.message);
        throw new Error(standardError.message);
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
      try {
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
      } catch (error) {
        const standardError = handleError(error, {
          action: 'fetch',
          resource: 'recipes',
          details: { params },
        });
        throw new Error(standardError.message);
      }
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
        const standardError = handleError(error, {
          action: 'fetch',
          details: { recipeId: id },
          resource: 'recipe',
        });
        throw new Error(standardError.message);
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
      try {
        // Generate the API payload from the store
        const payload = generateAPIPayload();

        if (!payload) {
          throw new Error(
            'Failed to generate API payload. Please ensure all required fields are filled.'
          );
        }

        return await recipeService.createRecipe(payload);
      } catch (error) {
        const standardError = handleError(error, {
          action: 'create',
          resource: 'recipe',
        });
        throw new Error(standardError.message);
      }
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
      try {
        await recipeService.deleteRecipe(id);
        removeRecipe(id);
        return id;
      } catch (error) {
        const standardError = handleError(error, {
          action: 'delete',
          resource: 'recipe',
          details: { recipeId: id },
        });
        throw new Error(standardError.message);
      }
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
      try {
        // Get the recipe store to generate the API payload
        const store = useRecipeStore.getState();
        const payload = store.generateAPIPayload();

        if (!payload) {
          throw new Error('Failed to generate update payload');
        }

        // For updates, we need to send the same format as create
        // The API expects the full payload, not partial updates
        return await recipeService.updateRecipe(id, payload);
      } catch (error) {
        const standardError = handleError(error, {
          action: 'update',
          resource: 'recipe',
          details: { recipeId: id },
        });
        throw new Error(standardError.message);
      }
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
      try {
        // Use the actual API service
        const blob = await recipeService.exportRecipe(recipeId);
        return blob;
      } catch (error) {
        const standardError = handleError(error, {
          action: 'export',
          resource: 'recipe',
          details: { recipeId },
        });
        throw new Error(standardError.message);
      }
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

// Import recipe from file (creates a new recipe)
export function useImportRecipe() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (file: File) => {
      try {
        // Use the actual API service
        await recipeService.importRecipe(file);
      } catch (error) {
        const standardError = handleError(error, {
          action: 'import',
          resource: 'recipe',
          details: { fileName: file.name, fileSize: file.size },
        });
        throw new Error(standardError.message);
      }
    },
    onSuccess: () => {
      // Invalidate queries to refresh the recipe list
      queryClient.invalidateQueries({
        queryKey: recipeKeys.lists(),
      });
      queryClient.invalidateQueries({
        queryKey: recipeKeys.all,
      });
    },
  });
}
