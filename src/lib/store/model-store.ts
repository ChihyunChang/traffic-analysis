import { create } from 'zustand';

import type { UIModelLabel } from '../validator/model';

export interface Model {
  id: string;
  name: string;
  modelName?: string; // Original model_name from API
  fileName?: string;
  model_kind: string; // Required: 'train_detection' or 'traffic_statistics'
  createdAt?: string;
  updatedAt?: string;
  creator?: string; // Username of the model creator
  description?: string;
  error?: string;
  uploadedAt?: string;
  parameters?: Record<string, string>;
  labels?: UIModelLabel[]; // Model labels
}

// ModelState interface is defined below after UploadProgress

export interface UploadProgress {
  progress: number;
  status: 'uploading' | 'processing' | 'error' | 'success';
  error?: string;
}

interface ModelState {
  models: Model[];
  isLoading: boolean;
  error: string | null;
  uploadProgress: Record<string, UploadProgress>;

  // Actions
  fetchModels: () => Promise<void>;
  setModels: (models: Model[]) => void;
  addModel: (model: Model) => void;
  removeModel: (id: string) => void;
  updateModel: (id: string, data: Partial<Model>) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  setUploadProgress: (id: string, progress: Partial<UploadProgress>) => void;
  clearUploadProgress: (id: string) => void;
}

export const useModelStore = create<ModelState>((set) => ({
  addModel: (model: Model) => {
    set((state) => ({
      models: [...state.models, model],
    }));
  },
  clearUploadProgress: (id) =>
    set((state) => {
      const newProgress = { ...state.uploadProgress };
      delete newProgress[id];
      return { uploadProgress: newProgress };
    }),
  error: null,
  fetchModels: async () => {
    set({ error: null, isLoading: true });
    try {
      // Import dynamically to avoid circular dependencies
      const { modelService } = await import('../api/model-service');
      const models = await modelService.getModels();
      set({ isLoading: false, models });
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : 'Failed to fetch models',
        isLoading: false,
      });
    }
  },

  isLoading: false,

  models: [],

  removeModel: (id: string) => {
    set((state) => ({
      models: state.models.filter((model) => model.id !== id),
    }));
  },

  setError: (error) => set({ error }),

  setLoading: (isLoading) => set({ isLoading }),

  setModels: (models) => set({ models }),

  setUploadProgress: (id, progress) =>
    set((state) => ({
      uploadProgress: {
        ...state.uploadProgress,
        [id]: { ...state.uploadProgress[id], ...progress },
      },
    })),

  updateModel: (id: string, data: Partial<Model>) => {
    set((state) => ({
      models: state.models.map((model) => (model.id === id ? { ...model, ...data } : model)),
    }));
  },

  uploadProgress: {},
}));
