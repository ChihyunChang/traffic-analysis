import { create } from "zustand";

import type { UIModelLabel } from '../validator/model';

export interface Model {
  id: string;
  name: string;
  fileName?: string;
  type: string;
  size: number;
  createdAt?: string;
  updatedAt?: string;
  creator?: string; // Username of the model creator
  description?: string;
  error?: string;
  uploadedAt?: string;
  parameters?: Record<string, string>;
  task?: string; // Optional task property for compatibility
  labels?: UIModelLabel[]; // Optional labels array for models that have them
}

interface ModelState {
  models: Model[];
  isLoading: boolean;
  error: string | null;

  // Actions
  fetchModels: () => Promise<void>;
  addModel: (model: Model) => void;
  removeModel: (id: string) => void;
  updateModel: (id: string, data: Partial<Model>) => void;
}

// Mock data - Simplified models only
const MOCK_MODELS: Model[] = [
  // Traffic Statistics Models
  {
    createdAt: "2024-06-10T09:30:00Z",
    description: "Basic vehicle detection model for traffic monitoring",
    id: "model_traffic_1",
    name: "Traffic Vehicle Detector v1.0",
    size: 8500000,
    status: "active",
    type: "trafficStatistics",
  },
  {
    createdAt: "2024-06-11T10:00:00Z",
    description: "Enhanced vehicle detection with improved accuracy",
    id: "model_traffic_2",
    name: "Traffic Vehicle Detector v2.0",
    size: 12000000,
    status: "active",
    type: "trafficStatistics",
  },
  {
    createdAt: "2024-06-12T11:30:00Z",
    description: "High-speed vehicle detection for highway monitoring",
    id: "model_traffic_3",
    name: "Highway Vehicle Detector v1.5",
    size: 10500000,
    status: "active",
    type: "trafficStatistics",
  },
  {
    createdAt: "2024-06-13T12:00:00Z",
    description: "All-weather vehicle detection with night vision",
    id: "model_traffic_4",
    name: "All-Weather Vehicle Detector v3.0",
    size: 15000000,
    status: "active",
    type: "trafficStatistics",
  },
  // Train Detection Models
  {
    createdAt: "2024-06-14T13:00:00Z",
    description: "Basic rail transit detection for urban transport",
    id: "model_train_1",
    name: "Urban Rail Detector v1.0",
    size: 35000000,
    status: "active",
    type: "trainDetection",
  },
  {
    createdAt: "2024-06-15T14:00:00Z",
    description: "Advanced rail transit with multi-class support",
    id: "model_train_2",
    name: "Multi-Rail Detector v2.0",
    size: 45000000,
    status: "active",
    type: "trainDetection",
  },
  {
    createdAt: "2024-06-16T15:00:00Z",
    description: "High-precision rail detection for safety monitoring",
    id: "model_train_3",
    name: "Rail Safety Monitor v1.5",
    size: 40000000,
    status: "active",
    type: "trainDetection",
  },
  {
    createdAt: "2024-06-17T16:00:00Z",
    description: "Real-time rail transit tracking system",
    id: "model_train_4",
    name: "Rail Transit Tracker v3.0",
    size: 55000000,
    status: "active",
    type: "trainDetection",
  },
];

export interface UploadProgress {
  progress: number;
  status: "uploading" | "processing" | "error" | "success";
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
      // Simulate API fetch
      await new Promise((resolve) => setTimeout(resolve, 1000));

      // In a real app, this would be an API call
      set({ isLoading: false, models: MOCK_MODELS });
    } catch (error) {
      set({
        error:
          error instanceof Error ? error.message : "Failed to fetch models",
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
      models: state.models.map((model) =>
        model.id === id ? { ...model, ...data } : model
      ),
    }));
  },

  uploadProgress: {},
}));
