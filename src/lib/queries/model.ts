import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { v4 as uuidv4 } from 'uuid';

import { modelService } from '../api';
import { ErrorService } from '../errors';
import { useModelStore } from '../store/model-store';
import type { UIModelLabel } from '../validator/model';
import { toAPILabels } from '../validator/model';

export const modelKeys = {
  all: ['models'] as const,
  detail: (id: string) => [...modelKeys.details(), id] as const,
  details: () => [...modelKeys.all, 'detail'] as const,
  list: (filters: string) => [...modelKeys.lists(), { filters }] as const,
  lists: () => [...modelKeys.all, 'list'] as const,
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
      const tempModel = {
        id: tempId,
        name: file.name,
        size: file.size,
        status: 'processing' as const,
        type: file.type || 'application/octet-stream',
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
      ErrorService.showSuccess('Model deleted successfully');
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
      kind: string;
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

      const apiLabels = toAPILabels(data.labels);

      const newModel = await modelService.createModel(data.file, {
        file_name: data.file.name,
        labels: JSON.stringify(apiLabels),
        model_id: data.modelId,
        model_name: data.name,
        kind: data.kind,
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
    onSuccess: () => {
      // Invalidate and refetch the models list
      queryClient.invalidateQueries({
        queryKey: modelKeys.lists(),
      });

      ErrorService.showSuccess('Model created successfully');
    },
  });
}

export function useUpdateModel() {
  const queryClient = useQueryClient();
  const updateModel = useModelStore((state) => state.updateModel);

  return useMutation({
    mutationFn: async ({ id, labels }: { id: string; labels: UIModelLabel[] }) => {
      const apiLabels = toAPILabels(labels);

      const updatedModel = await modelService.updateModel(id, { labels: apiLabels });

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

      ErrorService.showSuccess('Model updated successfully');
    },
  });
}
