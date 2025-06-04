import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { ErrorService } from '@/lib/errors';

// import { recipeService } from "../api/recipe-service";
import { useRecipeStore } from "../store/recipe-store";
import type { RecipeFormValues } from "../validator/recipe";
import { recipeSchema, recipesListSchema } from "../validator/recipe";
import type { Recipe } from "@/types/recipe";

// Helper function to generate regions for different road types
function generateRegionsForRoadType(roadType: string, baseX = 100, baseY = 100) {
  switch (roadType) {
    case "straight":
      return [
        {
          id: "region-1",
          name: "A",
          type: "areaOfInterest" as const,
          points: [
            { x: baseX, y: baseY },
            { x: baseX + 200, y: baseY },
            { x: baseX + 200, y: baseY + 200 },
            { x: baseX, y: baseY + 200 },
          ],
          color: "#FF6B6B",
        },
        {
          id: "region-2",
          name: "B",
          type: "areaOfInterest" as const,
          points: [
            { x: baseX + 300, y: baseY },
            { x: baseX + 500, y: baseY },
            { x: baseX + 500, y: baseY + 200 },
            { x: baseX + 300, y: baseY + 200 },
          ],
          color: "#4ECDC4",
        },
      ];
    case "tJunction":
      return [
        {
          id: "region-1",
          name: "A",
          type: "areaOfInterest" as const,
          points: [
            { x: baseX, y: baseY },
            { x: baseX + 150, y: baseY },
            { x: baseX + 150, y: baseY + 150 },
            { x: baseX, y: baseY + 150 },
          ],
          color: "#FF6B6B",
        },
        {
          id: "region-2",
          name: "B",
          type: "areaOfInterest" as const,
          points: [
            { x: baseX + 200, y: baseY },
            { x: baseX + 350, y: baseY },
            { x: baseX + 350, y: baseY + 150 },
            { x: baseX + 200, y: baseY + 150 },
          ],
          color: "#4ECDC4",
        },
        {
          id: "region-3",
          name: "C",
          type: "areaOfInterest" as const,
          points: [
            { x: baseX + 100, y: baseY + 200 },
            { x: baseX + 250, y: baseY + 200 },
            { x: baseX + 250, y: baseY + 350 },
            { x: baseX + 100, y: baseY + 350 },
          ],
          color: "#95E1D3",
        },
      ];
    case "crossroads":
      return [
        {
          id: "region-1",
          name: "A",
          type: "areaOfInterest" as const,
          points: [
            { x: baseX, y: baseY + 100 },
            { x: baseX + 100, y: baseY + 100 },
            { x: baseX + 100, y: baseY + 200 },
            { x: baseX, y: baseY + 200 },
          ],
          color: "#FF6B6B",
        },
        {
          id: "region-2",
          name: "B",
          type: "areaOfInterest" as const,
          points: [
            { x: baseX + 200, y: baseY + 100 },
            { x: baseX + 300, y: baseY + 100 },
            { x: baseX + 300, y: baseY + 200 },
            { x: baseX + 200, y: baseY + 200 },
          ],
          color: "#4ECDC4",
        },
        {
          id: "region-3",
          name: "C",
          type: "areaOfInterest" as const,
          points: [
            { x: baseX + 100, y: baseY },
            { x: baseX + 200, y: baseY },
            { x: baseX + 200, y: baseY + 100 },
            { x: baseX + 100, y: baseY + 100 },
          ],
          color: "#95E1D3",
        },
        {
          id: "region-4",
          name: "D",
          type: "areaOfInterest" as const,
          points: [
            { x: baseX + 100, y: baseY + 200 },
            { x: baseX + 200, y: baseY + 200 },
            { x: baseX + 200, y: baseY + 300 },
            { x: baseX + 100, y: baseY + 300 },
          ],
          color: "#FFE66D",
        },
      ];
    default:
      return [];
  }
}

// Helper function to generate connections based on road type
function generateConnectionsForRoadType(roadType: string) {
  switch (roadType) {
    case "straight":
      return [
        { id: "conn-1", sourceId: "region-1", destinationId: "region-2" },
      ];
    case "tJunction":
      return [
        { id: "conn-1", sourceId: "region-1", destinationId: "region-2" },
        { id: "conn-2", sourceId: "region-3", destinationId: "region-1" },
        { id: "conn-3", sourceId: "region-3", destinationId: "region-2" },
      ];
    case "crossroads":
      return [
        { id: "conn-1", sourceId: "region-1", destinationId: "region-2" },
        { id: "conn-2", sourceId: "region-3", destinationId: "region-4" },
        { id: "conn-3", sourceId: "region-1", destinationId: "region-4" },
        { id: "conn-4", sourceId: "region-3", destinationId: "region-2" },
        { id: "conn-5", sourceId: "region-1", destinationId: "region-3" },
        { id: "conn-6", sourceId: "region-2", destinationId: "region-4" },
      ];
    default:
      return [];
  }
}

// Helper function to generate model config
function generateModelConfig(taskType: string, index: number) {
  // Simple vehicle label for traffic statistics
  const vehicleLabels = [
    { id: "1", name: "vehicle", color: "#FF6B6B", confidence: 0.75, width_threshold: 32, height_threshold: 32, widthThreshold: 32, heightThreshold: 32, enabled: true },
  ];

  // Rail transit labels for train detection
  const railTransitLabels = [
    { id: "1", name: "train", color: "#FF6B6B", confidence: 0.85, width_threshold: 100, height_threshold: 80, widthThreshold: 100, heightThreshold: 80, enabled: true },
    { id: "2", name: "subway", color: "#4ECDC4", confidence: 0.8, width_threshold: 90, height_threshold: 70, widthThreshold: 90, heightThreshold: 70, enabled: true },
    { id: "3", name: "high_speed_rail", color: "#45B7D1", confidence: 0.9, width_threshold: 120, height_threshold: 90, widthThreshold: 120, heightThreshold: 90, enabled: true },
  ];

  // Determine model ID based on index
  const modelId = taskType === "trafficStatistics" 
    ? `model_traffic_${Math.min(index, 4)}` 
    : `model_train_${Math.min(index - 3, 4)}`;

  return {
    id: modelId,
    name: taskType === "trafficStatistics" 
      ? ["Traffic Vehicle Detector v1.0", "Traffic Vehicle Detector v2.0", "Highway Vehicle Detector v1.5", "All-Weather Vehicle Detector v3.0"][Math.min(index - 1, 3)]
      : ["Urban Rail Detector v1.0", "Multi-Rail Detector v2.0", "Rail Safety Monitor v1.5", "Rail Transit Tracker v3.0"][Math.min(index - 4, 3)],
    type: "object_detection",
    version: `v${Math.min(index, 3)}.0.0`,
    size: `${45 + index * 2}.${index % 10} MB`,
    labels: taskType === "trafficStatistics" ? vehicleLabels : railTransitLabels,
  };
}

// Helper function to generate more mock recipes
function generateAdditionalRecipes(): Recipe[] {
  const additionalRecipes: Recipe[] = [];
  
  // Generate more traffic statistics recipes
  for (let i = 7; i <= 25; i++) {
    additionalRecipes.push({
      confidenceThreshold: 0.7 + (i % 3) * 0.05,
      createdAt: new Date(2024, 0, i).toISOString(),
      description: `用於特定場景的交通流量統計方案 ${i}`,
      id: `recipe-${i}`,
      modelId: i % 2 === 0 ? "yolov8-traffic" : "yolov8-highway",
      name: `交通監測方案 ${i}`,
      regions: [
        {
          id: `region-${i * 2 - 1}`,
          name: `監測區域 A-${i}`,
          points: [
            { x: 100 + (i * 10) % 200, y: 200 + (i * 5) % 100 },
            { x: 500 + (i * 10) % 200, y: 200 + (i * 5) % 100 },
          ],
          type: "countLine" as const,
        },
        {
          id: `region-${i * 2}`,
          name: `監測區域 B-${i}`,
          points: [
            { x: 100 + (i * 10) % 200, y: 350 + (i * 5) % 100 },
            { x: 500 + (i * 10) % 200, y: 350 + (i * 5) % 100 },
          ],
          type: "areaOfInterest" as const,
        },
      ],
      status: i % 3 === 0 ? "inactive" : "active",
      taskType: "trafficStatistics",
    });
  }
  
  // Generate more train detection recipes
  for (let i = 26; i <= 40; i++) {
    additionalRecipes.push({
      confidenceThreshold: 0.85 + (i % 4) * 0.03,
      createdAt: new Date(2024, 1, i - 25).toISOString(),
      description: `鐵路系統列車監測方案 ${i - 25}`,
      id: `recipe-${i}`,
      modelId: i % 3 === 0 ? "yolov8-hsr" : "yolov8-train",
      name: `列車偵測方案 ${i - 25}`,
      regions: [
        {
          id: `region-${i * 2}`,
          name: `軌道區域 ${i - 25}`,
          points: [
            { x: 150 + (i * 15) % 100, y: 200 },
            { x: 650 - (i * 15) % 100, y: 200 },
            { x: 650 - (i * 15) % 100, y: 450 },
            { x: 150 + (i * 15) % 100, y: 450 },
          ],
          type: "areaOfInterest" as const,
        },
      ],
      status: i % 4 === 0 ? "inactive" : "active",
      taskType: "trainDetection",
    });
  }
  
  return additionalRecipes;
}

// Mock data for development - comprehensive list for testing
export const MOCK_RECIPES: Recipe[] = [
  // Demo Cross Intersection Recipe (based on provided JSON)
  {
    confidenceThreshold: 0.75,
    createdAt: "2025-01-04T14:08:00Z",
    description: "Cross intersection traffic flow analysis with vehicle detection",
    id: "recipe-demo-cross",
    modelId: "model_traffic_1",
    name: "Cross Intersection Traffic Analysis",
    regions: [
      {
        id: "4b8004be-fb1d-41a4-b413-c96ce4c7af04",
        name: "Entry Zone",
        points: [
          { x: 232, y: 208.40625 },
          { x: 193, y: 171.40625 },
          { x: 290, y: 183.40625 },
          { x: 276, y: 267.40625 },
          { x: 136, y: 252.40625 }
        ],
        type: "areaOfInterest" as const,
        color: "#FF6B6B"
      },
      {
        id: "79083ae2-e127-4f3c-b7da-ea4186e0fae0",
        name: "Exit Zone",
        points: [
          { x: -19, y: 336.40625 },
          { x: 171, y: 256.40625 },
          { x: 340, y: 279.40625 },
          { x: 355, y: 285.40625 },
          { x: 324, y: 372.40625 },
          { x: 288, y: 396.40625 },
          { x: 3, y: 395.40625 }
        ],
        type: "areaOfInterest" as const,
        color: "#4ECDC4"
      }
    ],
    connections: [
      {
        id: "conn-demo-1",
        sourceId: "4b8004be-fb1d-41a4-b413-c96ce4c7af04",
        destinationId: "79083ae2-e127-4f3c-b7da-ea4186e0fae0"
      }
    ],
    status: "active",
    taskType: "trafficStatistics",
    frameImageUrl: "/demo/intersection-cross.png",
    frameWidth: 600,  // Original canvas width when regions were drawn
    frameHeight: 400, // Original canvas height when regions were drawn
    roadType: "crossroads",
    modelConfig: {
      id: "model_traffic_1",
      name: "Traffic Vehicle Detector v1.0",
      type: "object_detection",
      version: "v1.0.0",
      size: "45.2 MB",
      labels: [
        {
          id: "1",
          name: "vehicle",
          color: "#FF6B6B",
          confidence: 0.75,
          width_threshold: 32,
          height_threshold: 32,
          widthThreshold: 32,
          heightThreshold: 32,
          enabled: true
        }
      ]
    }
  },
  // Traffic Statistics Recipes
  {
    confidenceThreshold: 0.7,
    createdAt: "2024-01-15T08:00:00Z",
    description: "用於監測市區主要道路的車流量統計",
    id: "recipe-1",
    modelId: "yolov8-traffic",
    name: "市區主幹道交通流量監測",
    regions: [
      {
        id: "region-1",
        name: "北向計數線",
        points: [
          { x: 100, y: 300 },
          { x: 700, y: 300 },
        ],
        type: "countLine" as const,
      },
      {
        id: "region-2",
        name: "南向計數線",
        points: [
          { x: 100, y: 400 },
          { x: 700, y: 400 },
        ],
        type: "countLine" as const,
      },
    ],
    status: "active",
    taskType: "trafficStatistics",
  },
  {
    confidenceThreshold: 0.75,
    createdAt: "2024-01-20T10:30:00Z",
    description: "複雜十字路口的多向車流統計分析",
    id: "recipe-2",
    modelId: "yolov8-traffic",
    name: "十字路口車流分析",
    regions: [
      {
        id: "region-3",
        name: "東西向計數區",
        points: [
          { x: 200, y: 200 },
          { x: 600, y: 200 },
          { x: 600, y: 300 },
          { x: 200, y: 300 },
        ],
        type: "areaOfInterest" as const,
      },
      {
        id: "region-4",
        name: "南北向計數區",
        points: [
          { x: 350, y: 100 },
          { x: 450, y: 100 },
          { x: 450, y: 500 },
          { x: 350, y: 500 },
        ],
        type: "areaOfInterest" as const,
      },
    ],
    status: "active",
    taskType: "trafficStatistics",
  },
  {
    confidenceThreshold: 0.8,
    createdAt: "2024-02-01T14:00:00Z",
    description: "高速公路多車道車流量即時統計",
    id: "recipe-3",
    modelId: "yolov8-highway",
    name: "高速公路車流監測",
    regions: [
      {
        id: "region-5",
        name: "車道1",
        points: [
          { x: 50, y: 350 },
          { x: 250, y: 350 },
        ],
        type: "countLine" as const,
      },
      {
        id: "region-6",
        name: "車道2",
        points: [
          { x: 260, y: 350 },
          { x: 460, y: 350 },
        ],
        type: "countLine" as const,
      },
      {
        id: "region-7",
        name: "車道3",
        points: [
          { x: 470, y: 350 },
          { x: 670, y: 350 },
        ],
        type: "countLine" as const,
      },
    ],
    status: "active",
    taskType: "trafficStatistics",
  },

  // Train Detection Recipes
  {
    confidenceThreshold: 0.85,
    createdAt: "2024-01-25T09:00:00Z",
    description: "監測列車進出站狀態及停靠時間",
    id: "recipe-4",
    modelId: "yolov8-train",
    name: "台北車站月台監測",
    regions: [
      {
        id: "region-8",
        name: "月台區域",
        points: [
          { x: 100, y: 200 },
          { x: 700, y: 200 },
          { x: 700, y: 500 },
          { x: 100, y: 500 },
        ],
        type: "areaOfInterest" as const,
      },
    ],
    status: "active",
    taskType: "trainDetection",
  },
  {
    confidenceThreshold: 0.9,
    createdAt: "2024-02-05T11:30:00Z",
    description: "偵測平交道區域的列車通過情況",
    id: "recipe-5",
    modelId: "yolov8-train",
    name: "鐵路平交道安全監測",
    regions: [
      {
        id: "region-9",
        name: "平交道偵測區",
        points: [
          { x: 150, y: 250 },
          { x: 650, y: 250 },
          { x: 650, y: 450 },
          { x: 150, y: 450 },
        ],
        type: "areaOfInterest" as const,
      },
    ],
    status: "active",
    taskType: "trainDetection",
  },
  {
    confidenceThreshold: 0.88,
    createdAt: "2024-01-18T13:45:00Z",
    description: "監測高速鐵路隧道進出口的列車狀態",
    id: "recipe-6",
    modelId: "yolov8-hsr",
    name: "高鐵隧道監測系統",
    regions: [
      {
        id: "region-10",
        name: "隧道入口",
        points: [
          { x: 200, y: 150 },
          { x: 600, y: 150 },
          { x: 600, y: 550 },
          { x: 200, y: 550 },
        ],
        type: "areaOfInterest" as const,
      },
    ],
    status: "inactive",
    taskType: "trainDetection",
  },
  
  // Add generated recipes to simulate many recipes
  ...generateAdditionalRecipes(),
];
export const MOCK_CLASS_CATEGORIES = [
  { id: "car", label: "Car" },
  { id: "truck", label: "Truck" },
  { id: "bus", label: "Bus" },
  { id: "motorcycle", label: "Motorcycle" },
  { id: "bicycle", label: "Bicycle" },
  { id: "person", label: "Person" },
  { id: "red_light", label: "Red Light" },
  { id: "green_light", label: "Green Light" },
  { id: "yellow_light", label: "Yellow Light" },
  { id: "vehicle", label: "Generic Vehicle" },
];

// Define query keys for recipes
export const recipeKeys = {
  all: ['recipes'] as const,
  detail: (id: string) => [...recipeKeys.details(), id] as const,
  details: () => [...recipeKeys.all, 'detail'] as const,
  list: (filters: string) => [...recipeKeys.lists(), { filters }] as const,
  lists: () => [...recipeKeys.all, 'list'] as const,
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
        // In production, replace with actual API call
        // const { data } = await clients.v1.private.get('/recipes');
        // const result = recipesListSchema.parse(data);
        
        // Using mock data for development - temporarily skip validation
        const result = MOCK_RECIPES as any[]; // Temporarily bypass type checking
        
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
        console.error("Error in useRecipes:", error);
        setError(error instanceof Error ? error.message : 'Failed to fetch recipes');
        throw error;
      } finally {
        setLoading(false);
      }
    },
    queryKey: recipeKeys.lists(),
    staleTime: 0, // Force refetch
    refetchOnMount: true,
  });
}

// Get a single recipe by ID
export function useRecipe(id: string) {
  const updateRecipe = useRecipeStore((state) => state.updateRecipe);

  return useQuery({
    enabled: !!id,
    queryFn: async () => {
      if (!id) return null;

      // In production, replace with actual API call
      // const { data } = await clients.v1.private.get(`/recipes/${id}`);
      // const result = recipeSchema.parse(data);

      // Using mock data for development
      const recipe = MOCK_RECIPES.find((r) => r.id === id);
      if (!recipe) throw new Error("Recipe not found");
      const result = recipeSchema.parse(recipe);
      
      updateRecipe(id, result);
      return result;
    },
    queryKey: recipeKeys.detail(id),
  });
}

// Create a new recipe
export function useCreateRecipe() {
  const queryClient = useQueryClient();
  const addRecipe = useRecipeStore((state) => state.addRecipe);
  const generateAPIPayload = useRecipeStore((state) => state.generateAPIPayload);
  const formValues = useRecipeStore((state) => state.formValues);

  return useMutation({
    mutationFn: async () => {
      // Generate the API payload from the store
      const payload = generateAPIPayload();
      
      if (!payload) {
        throw new Error("Failed to generate API payload. Please ensure all required fields are filled.");
      }

      // In production, use the actual API service
      // return await recipeService.createRecipe(payload);

      // Using mock implementation for development
      // Simulate API call
      return new Promise((resolve) => {
        setTimeout(() => {
          // Create a proper recipe response based on the payload
          const mockResponse = {
            classFilter: payload.models.map(m => m.label),
            confidenceThreshold: payload.models[0]?.confidence || 0.7,
            createdAt: new Date().toISOString(),
            description: formValues.description || `Auto-generated ${payload.kind} recipe`,
            id: `recipe-${Date.now()}`,
            inferenceStep: 3,
            modelId: payload.model_id.toString(),
            name: formValues.name || `${payload.kind === "train" ? "Train Detection" : "Traffic Statistics"} Recipe`,
            regions: payload.kind === "intersection" 
              ? payload.polygons.map(p => ({
                  id: p.id,
                  name: `Region ${p.id}`,
                  points: p.points,
                  type: "areaOfInterest" as const
                }))
              : [],
            status: "active" as const,
            taskType: payload.kind === "train" ? "trainDetection" as const : "trafficStatistics" as const,
            videoId: formValues.videoId || "video-1",
          };
          resolve(mockResponse);
        }, 1000);
      });
    },
    onError: (error) => {
      ErrorService.showError(error, {
        title: 'Failed to Create Recipe'
      });
    },
    onSuccess: (data) => {
      // Add the new recipe to the store
      if (data && data.id) {
        addRecipe(data);
      }
      
      queryClient.invalidateQueries({
        queryKey: recipeKeys.lists(),
      });

      ErrorService.showSuccess({ key: 'success.recipeCreated' });
    },
  });
}

// Delete a recipe
export function useDeleteRecipe() {
  const queryClient = useQueryClient();
  const removeRecipe = useRecipeStore((state) => state.removeRecipe);

  return useMutation({
    mutationFn: async (id: string) => {
      // In production, replace with actual API call
      // await clients.v1.private.delete(`/recipes/${id}`);
      
      // Using mock implementation for development
      // Simulate API call
      return new Promise<string>((resolve) => {
        setTimeout(() => {
          removeRecipe(id);
          resolve(id);
        }, 500);
      });
    },
    onError: (error) => {
      ErrorService.showError(error, {
        title: 'Failed to Delete Recipe'
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: recipeKeys.lists(),
      });
      
      ErrorService.showSuccess({ key: 'success.recipeDeleted' });
    },
  });
}

// Upload a video file
export function useUploadVideo() {
  return useMutation({
    mutationFn: async (file: File) => {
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
    onError: (error) => {
      ErrorService.showError(error, {
        title: 'Failed to Upload Video'
      });
    },
    onSuccess: () => {
      ErrorService.showSuccess({ key: 'success.videoUploaded' });
    },
  });
}

// Get recommended models for a specific task type
export function useRecommendedModels(taskType?: string) {
  return useQuery({
    enabled: !!taskType,
    queryFn: async () => {
      if (!taskType) return [];

      // In production, replace with actual API call
      // const { data } = await clients.v1.private.get(`/models/recommended?taskType=${taskType}`);
      // return data.models;

      // Using mock data for development
      return [
        { id: "model-1", name: "YOLOv8", recommended: true, type: "detection" },
        { id: "model-2", name: "EfficientDet", type: "detection" },
        { id: "model-3", name: "Traffic Counter v2", recommended: true, type: "counting" },
        { id: "model-4", name: "PedestrianTrack", recommended: true, type: "detection" },
        { id: "model-5", name: "TrafficLight Classifier", recommended: true, type: "classification" },
        { id: "model-6", name: "BicycleDetector Pro", type: "counting" },
        { id: "model-7", name: "PeopleCounter v3", recommended: true, type: "counting" },
        { id: "model-8", name: "WorkZoneDetector", type: "detection" },
      ];
    },
    queryKey: ["recommendedModels", taskType],
  });
}

// Hook for updating a recipe
export function useUpdateRecipe() {
  const queryClient = useQueryClient();
  const updateRecipe = useRecipeStore((state) => state.updateRecipe);

  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: RecipeFormValues }) => {
      // In production, use the actual API service
      // return await recipeService.updateRecipe(id, data);

      // Using mock implementation for development
      // Simulate API call
      return new Promise((resolve) => {
        setTimeout(() => {
          const mockResponse = {
            created_at: new Date().toISOString(),
            description: data.description,
            id,
            name: data.name,
            status: "active" as const,
            task_type: data.taskType,
          };
          resolve(mockResponse);
        }, 500);
      });
    },
    onError: (error) => {
      ErrorService.showError(error, {
        title: 'Failed to Update Recipe'
      });
    },
    onSuccess: (data, variables) => {
      // Update the recipe in the store
      updateRecipe(variables.id, data);
      
      // Invalidate queries
      queryClient.invalidateQueries({ queryKey: ["recipes"] });
      queryClient.invalidateQueries({ queryKey: ["recipe", variables.id] });

      ErrorService.showSuccess({ key: 'success.recipeUpdated' });
    },
  });
}

// Export recipe as JSON
export function useExportRecipe() {
  return useMutation({
    mutationFn: async (recipeId: string) => {
      // In production, use the actual API service
      // const blob = await recipeService.exportRecipe(recipeId);
      // return blob;
      
      // Mock implementation for development
      const recipe = MOCK_RECIPES.find((r) => r.id === recipeId);
      if (!recipe) throw new Error("Recipe not found");

      // Create clean export data (remove internal fields)
      const exportData = {
        metadata: {
          name: recipe.name,
          description: recipe.description,
          taskType: recipe.taskType,
          exportedAt: new Date().toISOString(),
          version: "1.0.0",
        },
        configuration: {
          regions: recipe.regions,
          connections: recipe.connections,
          roi: recipe.roi,
          modelId: recipe.modelId,
          modelName: recipe.modelName,
          modelConfig: recipe.modelConfig,
          classFilter: recipe.classFilter,
          confidenceThreshold: recipe.confidenceThreshold,
          inferenceStep: recipe.inferenceStep || 5,
          enableTracking: recipe.enableTracking || false,
          roadType: recipe.roadType,
        },
      };

      // Convert to blob to simulate API response
      const jsonString = JSON.stringify(exportData, null, 2);
      const blob = new Blob([jsonString], { type: 'application/json' });
      return blob;
    },
    onError: (error) => {
      ErrorService.showError(error, {
        title: 'Failed to Export Recipe'
      });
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
      
      ErrorService.showSuccess({ 
        message: 'Recipe exported successfully',
        title: 'Export Complete'
      });
    },
  });
}

// Import recipe from file (requires recipe ID)
export function useImportRecipe() {
  const queryClient = useQueryClient();
  const updateRecipe = useRecipeStore((state) => state.updateRecipe);
  
  return useMutation({
    mutationFn: async ({ recipeId, file }: { recipeId: string; file: File }) => {
      // In production, use the actual API service
      // await recipeService.importRecipe(recipeId, file);
      // const updatedRecipe = await recipeService.getRecipe(recipeId);
      // return updatedRecipe;
      
      // Mock implementation for development
      // Since the actual API updates an existing recipe, we'll simulate this
      const existingRecipe = MOCK_RECIPES.find(r => r.id === recipeId);
      if (!existingRecipe) {
        throw new Error('Recipe not found');
      }
      
      // Read the file content
      const text = await file.text();
      const data = JSON.parse(text);
      
      // Validate the imported data structure
      if (!data.metadata || !data.configuration) {
        throw new Error('Invalid recipe file format');
      }
      
      // Update the existing recipe with imported data
      const updatedRecipe = {
        ...existingRecipe,
        name: data.metadata.name,
        description: data.metadata.description,
        regions: data.configuration.regions || existingRecipe.regions,
        connections: data.configuration.connections || existingRecipe.connections,
        roi: data.configuration.roi || existingRecipe.roi,
        modelId: data.configuration.modelId || existingRecipe.modelId,
        modelName: data.configuration.modelName || existingRecipe.modelName,
        modelConfig: data.configuration.modelConfig || existingRecipe.modelConfig,
        classFilter: data.configuration.classFilter || existingRecipe.classFilter,
        confidenceThreshold: data.configuration.confidenceThreshold ?? existingRecipe.confidenceThreshold,
        inferenceStep: data.configuration.inferenceStep || existingRecipe.inferenceStep,
        enableTracking: data.configuration.enableTracking ?? existingRecipe.enableTracking,
        roadType: data.configuration.roadType || existingRecipe.roadType,
        updatedAt: new Date().toISOString(),
      };
      
      // Validate with schema
      const validatedRecipe = recipeSchema.parse(updatedRecipe);
      
      return validatedRecipe;
    },
    onError: (error) => {
      ErrorService.showError(error, {
        title: 'Failed to Import Recipe'
      });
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
      
      ErrorService.showSuccess({ 
        message: 'Recipe imported successfully',
        title: 'Import Complete'
      });
    },
  });
}