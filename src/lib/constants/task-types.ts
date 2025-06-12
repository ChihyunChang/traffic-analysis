/**
 * Task Type Constants and Mappings
 * 
 * This file centralizes all task type definitions, API mappings, colors, and translations
 * to ensure consistency across the application.
 */

// Base Task Types (for tasks and models)
export const BASE_TASK_TYPES = {
  TRAFFIC_STATISTICS: 'traffic_statistics',
  TRAIN_DETECTION: 'train_detection',
} as const;

// Model Task Types (for model creation/editing) - same as base
export const MODEL_TASK_TYPES = BASE_TASK_TYPES;

// Recipe Task Types (API format - snake_case)
export const RECIPE_TASK_TYPES = {
  
  TRAFFIC_STATISTICS_INTERSECTION: 'traffic_statistics_intersection',
  // Traffic Statistics variants
TRAFFIC_STATISTICS_STRAIGHT_ROAD: 'traffic_statistics_straight_road',
  TRAFFIC_STATISTICS_T_JUNCTION: 'traffic_statistics_t_junction',
  
  TRAIN_DETECTION_METRO: 'train_detection_metro',
  
TRAIN_DETECTION_THSR: 'train_detection_thsr',
  // Train Detection variants
TRAIN_DETECTION_TRA: 'train_detection_tra',
} as const;

// Type definitions
export type BaseTaskType = typeof BASE_TASK_TYPES[keyof typeof BASE_TASK_TYPES];
export type ModelTaskType = typeof MODEL_TASK_TYPES[keyof typeof MODEL_TASK_TYPES];
export type RecipeTaskType = typeof RECIPE_TASK_TYPES[keyof typeof RECIPE_TASK_TYPES];

// Task Type Colors (consistent across the app)
export const TASK_TYPE_COLORS = {
  [MODEL_TASK_TYPES.TRAFFIC_STATISTICS]: 'teal',
  [MODEL_TASK_TYPES.TRAIN_DETECTION]: 'indigo',
} as const;

// Get color for any task type (model or recipe)
export function getTaskTypeColor(taskType: string): string {
  // Check if it's a model task type
  if (taskType === MODEL_TASK_TYPES.TRAFFIC_STATISTICS) {
    return TASK_TYPE_COLORS[MODEL_TASK_TYPES.TRAFFIC_STATISTICS];
  }
  if (taskType === MODEL_TASK_TYPES.TRAIN_DETECTION) {
    return TASK_TYPE_COLORS[MODEL_TASK_TYPES.TRAIN_DETECTION];
  }
  
  // Check if it's a recipe task type (extract base type)
  if (taskType.startsWith('traffic_statistics')) {
    return TASK_TYPE_COLORS[MODEL_TASK_TYPES.TRAFFIC_STATISTICS];
  }
  if (taskType.startsWith('train_detection')) {
    return TASK_TYPE_COLORS[MODEL_TASK_TYPES.TRAIN_DETECTION];
  }
  
  // Legacy support for old formats
  if (taskType.includes('traffic') || taskType.includes('Statistics')) {
    return TASK_TYPE_COLORS[MODEL_TASK_TYPES.TRAFFIC_STATISTICS];
  }
  if (taskType.includes('train') || taskType.includes('Detection')) {
    return TASK_TYPE_COLORS[MODEL_TASK_TYPES.TRAIN_DETECTION];
  }
  
  // Default
  return 'gray';
}

// Translation key mappings
export const TASK_TYPE_TRANSLATION_KEYS = {
  // Model task types
  [MODEL_TASK_TYPES.TRAFFIC_STATISTICS]: 'models:taskType.trafficStatistics',
  [MODEL_TASK_TYPES.TRAIN_DETECTION]: 'models:taskType.trainDetection',
  
  // Recipe task types
  [RECIPE_TASK_TYPES.TRAFFIC_STATISTICS_STRAIGHT_ROAD]: 'recipes:taskType.trafficStatisticsStraightRoad',
  [RECIPE_TASK_TYPES.TRAFFIC_STATISTICS_INTERSECTION]: 'recipes:taskType.trafficStatisticsIntersection',
  [RECIPE_TASK_TYPES.TRAFFIC_STATISTICS_T_JUNCTION]: 'recipes:taskType.trafficStatisticsTJunction',
  [RECIPE_TASK_TYPES.TRAIN_DETECTION_TRA]: 'recipes:taskType.trainDetectionTRA',
  [RECIPE_TASK_TYPES.TRAIN_DETECTION_THSR]: 'recipes:taskType.trainDetectionTHSR',
  [RECIPE_TASK_TYPES.TRAIN_DETECTION_METRO]: 'recipes:taskType.trainDetectionMetro',
} as const;

// Convert from UI format to API format
export function convertToApiTaskType(uiTaskType: string): string {
  // Handle legacy hyphenated format
  const mapping: Record<string, string> = {
    'trafficStatistics-crossroads': RECIPE_TASK_TYPES.TRAFFIC_STATISTICS_INTERSECTION,
    'trafficStatistics-straight': RECIPE_TASK_TYPES.TRAFFIC_STATISTICS_STRAIGHT_ROAD,
    'trafficStatistics-tJunction': RECIPE_TASK_TYPES.TRAFFIC_STATISTICS_T_JUNCTION,
    'trainDetection-highSpeedRail': RECIPE_TASK_TYPES.TRAIN_DETECTION_THSR,
    'trainDetection-mrt': RECIPE_TASK_TYPES.TRAIN_DETECTION_METRO,
    'trainDetection-taiwanRailway': RECIPE_TASK_TYPES.TRAIN_DETECTION_TRA,
  };
  
  return mapping[uiTaskType] || uiTaskType;
}

// Convert from API format to UI format (for backwards compatibility)
export function convertFromApiTaskType(apiTaskType: string): string {
  // Reverse mapping
  const mapping: Record<string, string> = {
    [RECIPE_TASK_TYPES.TRAFFIC_STATISTICS_STRAIGHT_ROAD]: 'trafficStatistics-straight',
    [RECIPE_TASK_TYPES.TRAFFIC_STATISTICS_T_JUNCTION]: 'trafficStatistics-tJunction',
    [RECIPE_TASK_TYPES.TRAFFIC_STATISTICS_INTERSECTION]: 'trafficStatistics-crossroads',
    [RECIPE_TASK_TYPES.TRAIN_DETECTION_TRA]: 'trainDetection-taiwanRailway',
    [RECIPE_TASK_TYPES.TRAIN_DETECTION_THSR]: 'trainDetection-highSpeedRail',
    [RECIPE_TASK_TYPES.TRAIN_DETECTION_METRO]: 'trainDetection-mrt',
  };
  
  return mapping[apiTaskType] || apiTaskType;
}

// Normalize any task type format to API format
export function normalizeTaskType(taskType: string): string {
  // First check if it's already in API format
  if (Object.values(RECIPE_TASK_TYPES).includes(taskType as RecipeTaskType)) {
    return taskType;
  }
  
  // Otherwise convert from UI format
  return convertToApiTaskType(taskType);
}

// Get base task type from recipe task type
export function getBaseTaskType(recipeTaskType: string): ModelTaskType | null {
  if (recipeTaskType.startsWith('traffic_statistics')) {
    return MODEL_TASK_TYPES.TRAFFIC_STATISTICS;
  }
  if (recipeTaskType.startsWith('train_detection')) {
    return MODEL_TASK_TYPES.TRAIN_DETECTION;
  }
  
  // Legacy format support
  if (recipeTaskType.startsWith('trafficStatistics')) {
    return MODEL_TASK_TYPES.TRAFFIC_STATISTICS;
  }
  if (recipeTaskType.startsWith('trainDetection')) {
    return MODEL_TASK_TYPES.TRAIN_DETECTION;
  }
  
  return null;
}