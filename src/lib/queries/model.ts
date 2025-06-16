import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { v4 as uuidv4 } from 'uuid';

import type { ModelPaginationParams } from '../../types/pagination';
import { modelService } from '../api';
import { ErrorService } from '../errors';
import type { Model } from '../store/model-store';
import { useModelStore } from '../store/model-store';
import type { APIModelLabel, UIModelLabel } from '../validator/model';
import { ModelKind } from '../validator/model';
import { toAPILabels } from '../validator/model';

export const modelKeys = {
  all: ['models'] as const,
  detail: (id: string) => [...modelKeys.details(), id] as const,
  details: () => [...modelKeys.all, 'detail'] as const,
  labels: (id: string) => [...modelKeys.all, 'labels', id] as const,
  list: (filters: string) => [...modelKeys.lists(), { filters }] as const,
  lists: () => [...modelKeys.all, 'list'] as const,
  paginated: (params: ModelPaginationParams) => [...modelKeys.all, 'paginated', params] as const,
};

export function useModels() {
  const setModels = useModelStore((state) => state.setModels);
  const setLoading = useModelStore((state) => state.setLoading);
  const setError = useModelStore((state) => state.setError);

  return useQuery({
    queryFn: async () => {
      setLoading(true);
      try {
        const data = await modelService.getModels();
        setModels(data);
        setError(null);
        return data;
      } catch (error) {
        const errorInfo = ErrorService.parseError(error);
        setError(errorInfo.message);
        throw error;
      } finally {
        setLoading(false);
      }
    },
    queryKey: modelKeys.lists(),
    // Always fetch fresh data
refetchOnMount: true, 
    refetchOnWindowFocus: true,
    staleTime: 0,
  });
}

// Get paginated models
export function useModelsPaginated(params: ModelPaginationParams = {}) {
  return useQuery({
    queryFn: async () => {
      const result = await modelService.getModelsPaginated(params);

      // Sort models by creation date in descending order (newest first)
      const sortedModels = [...result.results].sort((a, b) => {
        const dateA = new Date(a.createdAt || 0).getTime();
        const dateB = new Date(b.createdAt || 0).getTime();
        return dateB - dateA; // Descending order (newest first)
      });

      return {
        ...result,
        results: sortedModels,
      };
    },
    queryKey: modelKeys.paginated(params),
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
}

export function useModelDetails(id: string) {
  const updateModel = useModelStore((state) => state.updateModel);

  return useQuery({
    enabled: !!id,
    queryFn: async () => {
      const data = await modelService.getModel(id);
      updateModel(id, data);
      return data;
    },
    queryKey: modelKeys.detail(id),
  });
}

export function useUploadModel() {
  const queryClient = useQueryClient();
  const addModel = useModelStore((state) => state.addModel);
  const setUploadProgress = useModelStore((state) => state.setUploadProgress);
  const clearUploadProgress = useModelStore((state) => state.clearUploadProgress);
  const updateModel = useModelStore((state) => state.updateModel);

  return useMutation({
    mutationFn: async (file: File) => {
      // Generate a temp ID for tracking upload progress
      const tempId = uuidv4();

      // Create a temporary model entry
      const tempModel: Model = {
        createdAt: new Date().toISOString(),
        id: tempId,
        model_kind: ModelKind.TrafficStatistics, // Default for temporary
        name: file.name,
        uploadedAt: new Date().toISOString(),
      };

      // Add to store
      addModel(tempModel);

      // Initialize progress
      setUploadProgress(tempId, {
        progress: 0,
        status: 'uploading',
      });

      try {
        // Upload the file
        // Note: Progress tracking is currently not implemented in the API
        const data = await modelService.uploadModel(file);

        // Update with real data from server
        updateModel(tempId, {
          id: data.id,
        });

        // Clear progress tracking
        clearUploadProgress(tempId);

        return data;
      } catch (error) {
        // Handle error
        const errorInfo = ErrorService.parseError(error);
        updateModel(tempId, {
          error: errorInfo.message,
        });

        setUploadProgress(tempId, {
          error: errorInfo.message,
          progress: 0,
          status: 'error',
        });

        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: modelKeys.lists(),
      });
    },
  });
}

export function useDeleteModel() {
  const queryClient = useQueryClient();
  const removeModel = useModelStore((state) => state.removeModel);

  return useMutation({
    mutationFn: async (id: string) => {
      await modelService.deleteModel(id);
      removeModel(id);
      return id;
    },
    onError: (error) => {
      ErrorService.showError(error, {
        title: 'Failed to delete model',
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: modelKeys.lists(),
      });
      ErrorService.showSuccess({ key: 'success.modelDeleted' });
    },
  });
}

export function useCreateModel() {
  const queryClient = useQueryClient();
  const addModel = useModelStore((state) => state.addModel);

  return useMutation({
    mutationFn: async (data: {
      file: File;
      name: string;
      labels: UIModelLabel[];
      modelId?: number;
      kind: ModelKind | string; // Accept ModelKind enum or string
      licenses_id?: string; // New required field from OpenAPI spec
    }) => {
      // Validate required fields per OpenAPI spec
      if (!data.name || data.name.trim().length === 0) {
        throw new Error('Model name is required');
      }
      if (!data.file) {
        throw new Error('Model file is required');
      }
      if (!data.labels || data.labels.length === 0) {
        throw new Error('At least one label is required');
      }
      if (!data.modelId) {
        throw new Error(
          'Model ID must be extracted from the uploaded model file. Please ensure the model file contains a valid model_id in its configuration.'
        );
      }
      if (!data.licenses_id) {
        throw new Error('License ID is required');
      }

      const apiLabels = toAPILabels(data.labels);

      const newModel = await modelService.createModel(data.file, {
        
description: '', 
        
file_name: data.file.name,
        
labels: JSON.stringify(apiLabels),
        
licenses_id: data.licenses_id,
        
model_id: data.modelId, 
        // New required field
model_kind: data.kind as ModelKind, 
        model_name: data.name,
        name: data.name, // Add empty description
      });

      // Update the store with the new model
      addModel(newModel);
      return newModel;
    },
    onError: (error) => {
      ErrorService.showError(error, {
        title: 'Failed to create model',
      });
    },
    onSuccess: (newModel) => {
      // Update the store immediately
      addModel(newModel);

      // Immediately update the query cache with the new model
      queryClient.setQueryData(modelKeys.lists(), (oldData: Model[] | undefined) => {
        if (oldData && Array.isArray(oldData)) {
          return [newModel, ...oldData];
        }
        return [newModel];
      });

      // Show success notification
      ErrorService.showSuccess({ key: 'success.modelCreated' });

      // Trigger background refetch to ensure data consistency  
      queryClient.invalidateQueries({
        queryKey: modelKeys.lists(),
      });
    },
  });
}

export function useUpdateModel() {
  const queryClient = useQueryClient();
  const updateModel = useModelStore((state) => state.updateModel);

  return useMutation({
    mutationFn: async ({ id, labels, name }: { id: string; labels?: UIModelLabel[]; name?: string }) => {
      const updateData: { labels?: APIModelLabel[]; name?: string } = {};
      
      if (labels) {
        updateData.labels = toAPILabels(labels);
      }
      if (name) {
        updateData.name = name;
      }

      const updatedModel = await modelService.updateModel(id, updateData);

      // Update the store with the updated model
      updateModel(id, updatedModel);
      return updatedModel;
    },
    onError: (error) => {
      ErrorService.showError(error, {
        title: 'Failed to update model',
      });
    },
    onSuccess: () => {
      // Invalidate and refetch the models list
      queryClient.invalidateQueries({
        queryKey: modelKeys.lists(),
      });

      ErrorService.showSuccess({ key: 'success.modelUpdated' });
    },
  });
}

// Query to fetch model labels - uses the model details endpoint
export function useModelLabels(modelId: string, taskType?: string) {
  return useQuery({
    enabled: !!modelId,
    queryFn: async () => {
      const model = await modelService.getModel(modelId);

      // Return the labels from the model if available
      if (model.labels && Array.isArray(model.labels) && model.labels.length > 0) {
        return model.labels;
      }

      // If no labels from API, provide sensible defaults based on model kind
      const fallbackLabels: UIModelLabel[] = [];
      
      // Check if it's a traffic statistics model
      if (model.model_kind === ModelKind.TrafficStatistics || taskType === 'trafficStatistics') {
        // Common traffic detection labels
        const trafficLabels = [
          { color: '#FF6B6B', id: 'car', name: 'car' },
          { color: '#4ECDC4', id: 'truck', name: 'truck' },
          { color: '#45B7D1', id: 'bus', name: 'bus' },
          { color: '#FECA57', id: 'motorcycle', name: 'motorcycle' },
          { color: '#48DBFB', id: 'bicycle', name: 'bicycle' },
          { color: '#FF9FF3', id: 'person', name: 'person' },
        ];
        
        trafficLabels.forEach((labelInfo, index) => {
          fallbackLabels.push({
            areaThreshold: 1024,
            color: labelInfo.color,
            confidence: 0.75,
            enabled: true,
            heightThreshold: 32,
            id: `default_${labelInfo.id}_${index}`,
            name: labelInfo.name,
            widthThreshold: 32,
          });
        });
        
        return fallbackLabels;
      }
      
      // Return empty array if no labels and no applicable fallbacks
      return [];
    },
    queryKey: modelKeys.labels(modelId),
    // Cache for 5 minutes
    staleTime: 5 * 60 * 1000,
  });
}
