import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { ErrorService } from '@/lib/errors';
import type { Recipe } from "@/types/recipe";

// import { recipeService } from "../api/recipe-service";
import { useRecipeStore } from "../store/recipe-store";
import type { RecipeFormValues } from "../validator/recipe";
import { recipeSchema, recipesListSchema } from "../validator/recipe";

// Helper function to generate regions for different road types
function generateRegionsForRoadType(roadType: string, baseX = 100, baseY = 100) {
  switch (roadType) {
    case "straight":
      return [
        {
          color: "#FF6B6B",
          id: "region-1",
          name: "A",
          points: [
            { x: baseX, y: baseY },
            { x: baseX + 200, y: baseY },
            { x: baseX + 200, y: baseY + 200 },
            { x: baseX, y: baseY + 200 },
          ],
          type: "areaOfInterest" as const,
        },
        {
          color: "#4ECDC4",
          id: "region-2",
          name: "B",
          points: [
            { x: baseX + 300, y: baseY },
            { x: baseX + 500, y: baseY },
            { x: baseX + 500, y: baseY + 200 },
            { x: baseX + 300, y: baseY + 200 },
          ],
          type: "areaOfInterest" as const,
        },
      ];
    case "tJunction":
      return [
        {
          color: "#FF6B6B",
          id: "region-1",
          name: "A",
          points: [
            { x: baseX, y: baseY },
            { x: baseX + 150, y: baseY },
            { x: baseX + 150, y: baseY + 150 },
            { x: baseX, y: baseY + 150 },
          ],
          type: "areaOfInterest" as const,
        },
        {
          color: "#4ECDC4",
          id: "region-2",
          name: "B",
          points: [
            { x: baseX + 200, y: baseY },
            { x: baseX + 350, y: baseY },
            { x: baseX + 350, y: baseY + 150 },
            { x: baseX + 200, y: baseY + 150 },
          ],
          type: "areaOfInterest" as const,
        },
        {
          color: "#95E1D3",
          id: "region-3",
          name: "C",
          points: [
            { x: baseX + 100, y: baseY + 200 },
            { x: baseX + 250, y: baseY + 200 },
            { x: baseX + 250, y: baseY + 350 },
            { x: baseX + 100, y: baseY + 350 },
          ],
          type: "areaOfInterest" as const,
        },
      ];
    case "crossroads":
      return [
        {
          color: "#FF6B6B",
          id: "region-1",
          name: "A",
          points: [
            { x: baseX, y: baseY + 100 },
            { x: baseX + 100, y: baseY + 100 },
            { x: baseX + 100, y: baseY + 200 },
            { x: baseX, y: baseY + 200 },
          ],
          type: "areaOfInterest" as const,
        },
        {
          color: "#4ECDC4",
          id: "region-2",
          name: "B",
          points: [
            { x: baseX + 200, y: baseY + 100 },
            { x: baseX + 300, y: baseY + 100 },
            { x: baseX + 300, y: baseY + 200 },
            { x: baseX + 200, y: baseY + 200 },
          ],
          type: "areaOfInterest" as const,
        },
        {
          color: "#95E1D3",
          id: "region-3",
          name: "C",
          points: [
            { x: baseX + 100, y: baseY },
            { x: baseX + 200, y: baseY },
            { x: baseX + 200, y: baseY + 100 },
            { x: baseX + 100, y: baseY + 100 },
          ],
          type: "areaOfInterest" as const,
        },
        {
          color: "#FFE66D",
          id: "region-4",
          name: "D",
          points: [
            { x: baseX + 100, y: baseY + 200 },
            { x: baseX + 200, y: baseY + 200 },
            { x: baseX + 200, y: baseY + 300 },
            { x: baseX + 100, y: baseY + 300 },
          ],
          type: "areaOfInterest" as const,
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
        { destinationId: "region-2", id: "conn-1", sourceId: "region-1" },
      ];
    case "tJunction":
      return [
        { destinationId: "region-2", id: "conn-1", sourceId: "region-1" },
        { destinationId: "region-1", id: "conn-2", sourceId: "region-3" },
        { destinationId: "region-2", id: "conn-3", sourceId: "region-3" },
      ];
    case "crossroads":
      return [
        { destinationId: "region-2", id: "conn-1", sourceId: "region-1" },
        { destinationId: "region-4", id: "conn-2", sourceId: "region-3" },
        { destinationId: "region-4", id: "conn-3", sourceId: "region-1" },
        { destinationId: "region-2", id: "conn-4", sourceId: "region-3" },
        { destinationId: "region-3", id: "conn-5", sourceId: "region-1" },
        { destinationId: "region-4", id: "conn-6", sourceId: "region-2" },
      ];
    default:
      return [];
  }
}

// Helper function to generate model config
function generateModelConfig(taskType: string, index: number) {
  // Simple vehicle label for traffic statistics
  const vehicleLabels = [
    { color: "#FF6B6B", confidence: 0.75, enabled: true, heightThreshold: 32, height_threshold: 32, id: "1", name: "vehicle", widthThreshold: 32, width_threshold: 32 },
  ];

  // Rail transit labels for train detection
  const railTransitLabels = [
    { color: "#FF6B6B", confidence: 0.85, enabled: true, heightThreshold: 80, height_threshold: 80, id: "1", name: "train", widthThreshold: 100, width_threshold: 100 },
    { color: "#4ECDC4", confidence: 0.8, enabled: true, heightThreshold: 70, height_threshold: 70, id: "2", name: "subway", widthThreshold: 90, width_threshold: 90 },
    { color: "#45B7D1", confidence: 0.9, enabled: true, heightThreshold: 90, height_threshold: 90, id: "3", name: "high_speed_rail", widthThreshold: 120, width_threshold: 120 },
  ];

  // Determine model ID based on index
  const modelId = taskType === "trafficStatistics" 
    ? `model_traffic_${Math.min(index, 4)}` 
    : `model_train_${Math.min(index - 3, 4)}`;

  return {
    id: modelId,
    labels: taskType === "trafficStatistics" ? vehicleLabels : railTransitLabels,
    name: taskType === "trafficStatistics" 
      ? ["Traffic Vehicle Detector v1.0", "Traffic Vehicle Detector v2.0", "Highway Vehicle Detector v1.5", "All-Weather Vehicle Detector v3.0"][Math.min(index - 1, 3)]
      : ["Urban Rail Detector v1.0", "Multi-Rail Detector v2.0", "Rail Safety Monitor v1.5", "Rail Transit Tracker v3.0"][Math.min(index - 4, 3)],
    size: `${45 + index * 2}.${index % 10} MB`,
    type: "object_detection",
    version: `v${Math.min(index, 3)}.0.0`,
  };
}

// Helper function to generate more mock recipes
function generateAdditionalRecipes(): Recipe[] {
  const additionalRecipes: Recipe[] = [];
  
  // Generate more traffic statistics recipes
  for (let i = 7; i <= 25; i++) {
    additionalRecipes.push({
      activeUsedTasksCount: Math.floor(Math.random() * 5),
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
      totalUsedTasksCount: Math.floor(Math.random() * 20) + 5,
    });
  }
  
  // Generate more train detection recipes
  for (let i = 26; i <= 40; i++) {
    additionalRecipes.push({
      activeUsedTasksCount: Math.floor(Math.random() * 3),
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
      totalUsedTasksCount: Math.floor(Math.random() * 10) + 2,
    });
  }
  
  return additionalRecipes;
}

// Mock data for development - comprehensive list for testing
export const MOCK_RECIPES: Recipe[] = [
  // Demo Cross Intersection Recipe (based on provided JSON)
  {
    activeUsedTasksCount: 3,
    confidenceThreshold: 0.75,
    connections: [
      {
        destinationId: "79083ae2-e127-4f3c-b7da-ea4186e0fae0",
        id: "conn-demo-1",
        sourceId: "4b8004be-fb1d-41a4-b413-c96ce4c7af04"
      }
    ],
    createdAt: "2025-01-04T14:08:00Z",
    description: "Cross intersection traffic flow analysis with vehicle detection",
    // Original canvas width when regions were drawn
frameHeight: 400,
    
frameImageUrl: "/demo/intersection-cross.png",
    
frameWidth: 600,
    
id: "recipe-demo-cross",
    
modelConfig: {
      id: "model_traffic_1",
      name: "Traffic Vehicle Detector v1.0",
      size: "45.2 MB",
      labels: [
        {
          id: "1",
          color: "#FF6B6B",
          name: "vehicle",
          confidence: 0.75,
          height_threshold: 32,
          width_threshold: 32,
          area_threshold: 1024,
          heightThreshold: 32,
          widthThreshold: 32,
          areaThreshold: 1024,
          enabled: true
        }
      ],
      type: "object_detection",
      version: "v1.0.0"
    },
    
modelId: "model_traffic_1",
    
name: "Cross Intersection Traffic Analysis",
    
regions: [
      {
        color: "#FF6B6B",
        id: "4b8004be-fb1d-41a4-b413-c96ce4c7af04",
        name: "Entry Zone",
        points: [
          { x: 232, y: 208.40625 },
          { x: 193, y: 171.40625 },
          { x: 290, y: 183.40625 },
          { x: 276, y: 267.40625 },
          { x: 136, y: 252.40625 }
        ],
        type: "areaOfInterest" as const
      },
      {
        color: "#4ECDC4",
        id: "79083ae2-e127-4f3c-b7da-ea4186e0fae0",
        name: "Exit Zone",
        points: [
          { x: 10, y: 336.40625 },
          { x: 171, y: 256.40625 },
          { x: 340, y: 279.40625 },
          { x: 355, y: 285.40625 },
          { x: 324, y: 372.40625 },
          { x: 288, y: 396.40625 },
          { x: 10, y: 395.40625 }
        ],
        type: "areaOfInterest" as const
      }
    ],
    
// Original canvas height when regions were drawn
roadType: "crossroads",  
    
status: "active", 
    
taskType: "trafficStatistics",
    
totalUsedTasksCount: 15
  },
  // New Cross Intersection Recipe with custom polygons
  {
    activeUsedTasksCount: 2,
    confidenceThreshold: 0.8,
    connections: [
      {
        destinationId: "7adfb206-37b9-4391-80f9-7cdb549c333e",
        id: "conn-custom-1",
        sourceId: "0a68fa25-4f5e-4969-bc00-2ac6e36ef21c"
      },
      {
        destinationId: "c2bfa7fe-8ced-4415-b37b-8402bbc17c90",
        id: "conn-custom-2",
        sourceId: "0a68fa25-4f5e-4969-bc00-2ac6e36ef21c"
      },
      {
        destinationId: "e21998ed-322a-43c2-8259-e1c29c1340bb",
        id: "conn-custom-3",
        sourceId: "0a68fa25-4f5e-4969-bc00-2ac6e36ef21c"
      }
    ],
    createdAt: "2025-01-04T16:30:00Z",
    description: "Advanced cross intersection monitoring with multiple detection zones",
    frameHeight: 400,
    frameImageUrl: "/demo/intersection-cross-custom.png",
    frameWidth: 600,
    id: "recipe-cross-custom",
    modelConfig: {
      id: "model_traffic_2",
      name: "Traffic Vehicle Detector v2.0",
      size: "47.2 MB",
      labels: [
        {
          id: "1",
          color: "#FF6B6B",
          name: "vehicle",
          confidence: 0.8,
          height_threshold: 32,
          width_threshold: 32,
          area_threshold: 1024,
          heightThreshold: 32,
          widthThreshold: 32,
          areaThreshold: 1024,
          enabled: true
        },
        {
          id: "2",
          color: "#4ECDC4",
          name: "truck",
          confidence: 0.75,
          height_threshold: 48,
          width_threshold: 48,
          area_threshold: 2304,
          heightThreshold: 48,
          widthThreshold: 48,
          areaThreshold: 2304,
          enabled: true
        },
        {
          id: "3",
          color: "#95E1D3",
          name: "bus",
          confidence: 0.75,
          height_threshold: 48,
          width_threshold: 48,
          area_threshold: 2304,
          heightThreshold: 48,
          widthThreshold: 48,
          areaThreshold: 2304,
          enabled: true
        }
      ],
      type: "object_detection",
      version: "v2.0.0"
    },
    modelId: "model_traffic_2",
    name: "Cross Intersection Multi-Zone Analysis",
    regions: [
      {
        color: "#FF6B6B",
        id: "0a68fa25-4f5e-4969-bc00-2ac6e36ef21c",
        name: "West Entry Zone",
        points: [
          { x: 0, y: 146.40625 },
          { x: 235, y: 152.40625 },
          { x: 139, y: 232.40625 },
          { x: 6, y: 224.40625 }
        ],
        type: "areaOfInterest" as const
      },
      {
        color: "#4ECDC4",
        id: "7adfb206-37b9-4391-80f9-7cdb549c333e",
        name: "East Exit Zone",
        points: [
          { x: 301, y: 153.40625 },
          { x: 599, y: 169.40625 },
          { x: 598, y: 227.40625 },
          { x: 340, y: 246.40625 }
        ],
        type: "areaOfInterest" as const
      },
      {
        color: "#95E1D3",
        id: "c2bfa7fe-8ced-4415-b37b-8402bbc17c90",
        name: "North Exit Zone",
        points: [
          { x: 183, y: 93.40625 },
          { x: 203, y: 88.40625 },
          { x: 322, y: 147.40625 },
          { x: 214, y: 150.40625 }
        ],
        type: "areaOfInterest" as const
      },
      {
        color: "#FFE66D",
        id: "e21998ed-322a-43c2-8259-e1c29c1340bb",
        name: "South Exit Zone",
        points: [
          { x: 132, y: 240.40625 },
          { x: 419, y: 247.40625 },
          { x: 596, y: 392.40625 },
          { x: 98, y: 396.40625 }
        ],
        type: "areaOfInterest" as const
      }
    ],
    roadType: "crossroads",
    status: "active",
    taskType: "trafficStatistics",
    totalUsedTasksCount: 8
  },
  // Traffic Statistics Recipes
  {
    activeUsedTasksCount: 5,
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
    totalUsedTasksCount: 23,
  },
  {
    activeUsedTasksCount: 1,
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
    totalUsedTasksCount: 12,
  },
  {
    activeUsedTasksCount: 4,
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
    totalUsedTasksCount: 7,
  },

  // Train Detection Recipes
  {
    activeUsedTasksCount: 0,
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
    totalUsedTasksCount: 3,
  },
  {
    activeUsedTasksCount: 2,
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
    totalUsedTasksCount: 5,
  },
  {
    activeUsedTasksCount: 0,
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
    totalUsedTasksCount: 2,
  },
  // Urban Rail Detection Recipe
  {
    activeUsedTasksCount: 1,
    confidenceThreshold: 0.85,
    createdAt: "2025-01-06T14:30:00Z",
    description: "Advanced urban rail and subway detection system for multi-type train monitoring",
    frameHeight: 400,
    frameImageUrl: "/demo/urban-rail-detection.png",
    frameWidth: 600,
    id: "recipe-urban-rail",
    modelConfig: {
      id: "model_train_1",
      name: "Urban Rail Detector v1.0",
      size: "52.3 MB",
      labels: [
        {
          id: "1",
          color: "#FF6B6B",
          name: "train",
          confidence: 0.85,
          height_threshold: 80,
          width_threshold: 100,
          area_threshold: 8000,
          heightThreshold: 80,
          widthThreshold: 100,
          areaThreshold: 8000,
          enabled: false
        },
        {
          id: "2",
          color: "#4ECDC4",
          name: "subway",
          confidence: 0.8,
          height_threshold: 70,
          width_threshold: 90,
          area_threshold: 6300,
          heightThreshold: 70,
          widthThreshold: 90,
          areaThreshold: 6300,
          enabled: true
        },
        {
          id: "3",
          color: "#45B7D1",
          name: "high_speed_rail",
          confidence: 0.9,
          height_threshold: 90,
          width_threshold: 120,
          area_threshold: 10800,
          heightThreshold: 90,
          widthThreshold: 120,
          areaThreshold: 10800,
          enabled: false
        }
      ],
      type: "object_detection",
      version: "v1.0.0"
    },
    modelId: "model_train_1",
    name: "Urban Rail Detection System",
    regions: [
      {
        id: "region-urban-rail",
        name: "Rail Detection Area",
        points: [
          { x: 1, y: 136.3125 },
          { x: 599, y: 136.3125 },
          { x: 599, y: 343.3125 },
          { x: 1, y: 343.3125 },
        ],
        type: "areaOfInterest" as const,
      },
    ],
    roi: {
      x1: 1,
      x2: 599,
      y1: 136.3125,
      y2: 343.3125
    },
    status: "active",
    taskType: "trainDetection",
    totalUsedTasksCount: 6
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
    // Force refetch
refetchOnMount: true, 
    staleTime: 0,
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
      console.log("=== Recipe Creation - Mutation Started ===");
      console.log("Current form values before payload generation:", formValues);
      
      // Generate the API payload from the store
      const payload = generateAPIPayload();
      
      if (!payload) {
        console.error("Failed to generate API payload");
        throw new Error("Failed to generate API payload. Please ensure all required fields are filled.");
      }

      console.log("=== Final API Payload to be sent ===");
      console.log(JSON.stringify(payload, null, 2));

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
          console.log("Mock response created:", mockResponse);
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
        configuration: {
          classFilter: recipe.classFilter,
          confidenceThreshold: recipe.confidenceThreshold,
          connections: recipe.connections,
          enableTracking: recipe.enableTracking || false,
          inferenceStep: recipe.inferenceStep || 5,
          modelConfig: recipe.modelConfig,
          modelId: recipe.modelId,
          modelName: recipe.modelName,
          regions: recipe.regions,
          roadType: recipe.roadType,
          roi: recipe.roi,
        },
        metadata: {
          description: recipe.description,
          exportedAt: new Date().toISOString(),
          name: recipe.name,
          taskType: recipe.taskType,
          version: "1.0.0",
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
        classFilter: data.configuration.classFilter || existingRecipe.classFilter,
        confidenceThreshold: data.configuration.confidenceThreshold ?? existingRecipe.confidenceThreshold,
        connections: data.configuration.connections || existingRecipe.connections,
        description: data.metadata.description,
        enableTracking: data.configuration.enableTracking ?? existingRecipe.enableTracking,
        inferenceStep: data.configuration.inferenceStep || existingRecipe.inferenceStep,
        modelConfig: data.configuration.modelConfig || existingRecipe.modelConfig,
        modelId: data.configuration.modelId || existingRecipe.modelId,
        modelName: data.configuration.modelName || existingRecipe.modelName,
        name: data.metadata.name,
        regions: data.configuration.regions || existingRecipe.regions,
        roadType: data.configuration.roadType || existingRecipe.roadType,
        roi: data.configuration.roi || existingRecipe.roi,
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