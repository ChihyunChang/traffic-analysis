import { getProxiedImageUrl } from './utils/image-proxy';
import type { APIRecipeResponse, RecipeResponse, RoadType, TaskType } from './validator/recipe';

/**
 * Default region colors
 */
const DEFAULT_REGION_COLORS = [
  '#FF6B6B', // Red
  '#4ECDC4', // Teal
  '#95E1D3', // Light teal
  '#FFE66D', // Yellow
  '#6C5CE7', // Purple
  '#A8E6CF', // Light green
  '#FFD3B6', // Light orange
  '#FFA8B8', // Light pink
];

function getDefaultRegionColor(index: number): string {
  return DEFAULT_REGION_COLORS[index % DEFAULT_REGION_COLORS.length];
}

// Type for parsed polygon data
interface PolygonData {
  polygons?: Array<{
    id: string;
    name: string;
    points: Array<{ x: number; y: number }>;
    color?: string;
  }>;
  routes?: Array<{
    from: string;
    to: string;
  }>;
}

/**
 * Convert API recipe response to UI recipe format
 */
export function parseAPIRecipeToUI(apiRecipe: APIRecipeResponse): RecipeResponse {
  // Parse polygons - it might be an array with a JSON string, or a direct object
  let polygonsData: PolygonData | null = null;
  if (apiRecipe.polygons) {
    try {
      // Handle array format from API
      if (Array.isArray(apiRecipe.polygons) && apiRecipe.polygons.length > 0) {
        const firstItem = apiRecipe.polygons[0];
        polygonsData = typeof firstItem === 'string' ? JSON.parse(firstItem) : firstItem;
      } else if (typeof apiRecipe.polygons === 'string') {
        polygonsData = JSON.parse(apiRecipe.polygons);
      } else {
        polygonsData = apiRecipe.polygons as PolygonData;
      }
    } catch (error) {
      console.error('Failed to parse polygons:', error);
    }
  }

  // Extract regions from polygons
  const regions = [];
  const connections = [];

  if (polygonsData?.polygons) {
    regions.push(
      ...polygonsData.polygons.map((polygon, index) => ({
        color: polygon.color || getDefaultRegionColor(index),
        id: polygon.id,
        name: polygon.name || '',
        points: polygon.points,
        type: 'areaOfInterest' as const,
      }))
    );
  }

  if (polygonsData?.routes) {
    connections.push(
      ...polygonsData.routes.map((route, index) => ({
        destinationId: route.to,
        id: `conn-${index}`,
        sourceId: route.from,
      }))
    );
  }

  // Convert ROI array to object or points to ROI
  let roi = undefined;
  if (apiRecipe.points && apiRecipe.points.length === 4) {
    // New format: convert points array to ROI object
    // Find min/max x and y values to create bounding box
    const xValues = apiRecipe.points.map(p => p.x);
    const yValues = apiRecipe.points.map(p => p.y);
    roi = {
      x1: Math.min(...xValues),
      x2: Math.max(...xValues),
      y1: Math.min(...yValues),
      y2: Math.max(...yValues),
    };
  } else if (apiRecipe.roi) {
    // Legacy format: Handle array format from API
    const roiArray = apiRecipe.roi;

    if (Array.isArray(roiArray) && roiArray.length === 4) {
      roi = {
        x1: roiArray[0],
        x2: roiArray[2],
        y1: roiArray[1],
        y2: roiArray[3],
      };
    }
  }

  // Map labels to model config - using new UI-focused structure
  // Note: The API only returns labels that are enabled in the recipe
  // We'll need to merge with all model labels later to show disabled ones
  const modelConfig = {
    confidence: apiRecipe.labels[0]?.confidence || 0.75,
    labels: apiRecipe.labels.map((label, index) => ({
      areaThreshold: label.area_threshold || 0,
      color: label.color,
      confidence: label.confidence,
      enabled: true, // These are the enabled labels from the recipe
      heightThreshold: label.height_threshold,
      id: `label_${index}`,
      name: label.label,
      widthThreshold: label.width_threshold,
    })),
    modelId: apiRecipe.modelops_id.toString(),
  };

  // Map API kind to proper task type format
  let taskType: string;
  if (apiRecipe.kind === 'train') {
    // For train type, check if sub_type is available in extended data
    const trainSubtype = (apiRecipe as any).train_subtype || 'tra'; // default to TRA
    if (trainSubtype === 'tra') {
      taskType = 'train_detection_tra';
    } else if (trainSubtype === 'thsr') {
      taskType = 'train_detection_thsr';
    } else if (trainSubtype === 'metro') {
      taskType = 'train_detection_metro';
    } else {
      taskType = 'train_detection_tra'; // default
    }
  } else {
    // Traffic statistics subtypes
    if (apiRecipe.sub_type === 'cross') {
      taskType = 'traffic_statistics_intersection';
    } else if (apiRecipe.sub_type === 't') {
      taskType = 'traffic_statistics_t_junction';
    } else {
      taskType = 'traffic_statistics_straight_road';
    }
  }

  // Map sub_type to roadType for traffic tasks
  let roadType: RoadType | undefined = undefined;
  if (apiRecipe.kind !== 'train') {
    if (apiRecipe.sub_type === 'cross') {
      roadType = 'crossroads';
    } else if (apiRecipe.sub_type === 't') {
      roadType = 'tJunction';
    } else {
      roadType = 'straight';
    }
  }

  // Handle frame URL - use proxy if needed
  const frameUrl = getProxiedImageUrl(apiRecipe.frame);

  // For backward compatibility: The API uses description field to store the recipe name
  // Generate a default name if description is empty
  const recipeName =
    apiRecipe.description ||
    (apiRecipe.kind === 'train'
      ? `Train Detection Recipe ${apiRecipe.id}`
      : `Traffic Statistics Recipe ${apiRecipe.id}`);

  return {
    // Add task count fields for table display
    activeUsedTasksCount: 0,

    classFilter: apiRecipe.labels.map((l) => l.label),

    confidenceThreshold: apiRecipe.labels[0]?.confidence || 0.75,

    connections: connections.length > 0 ? connections : undefined,

    // Assume HD video frame height
    createdAt: apiRecipe.created_time || new Date().toISOString(),

    
    // Map creator info if available
createdBy: apiRecipe.created_user,

    
// Use the description from API as the recipe name for UI
description: '',

    
extractedFrame: frameUrl,

    
id: apiRecipe.id.toString(),

    
modelConfig,

    
modelId: apiRecipe.modelops_id.toString(),

    
name: recipeName,

    
regions,

    
roadType,

    
roi,

    
    status: 'active',

    

taskType: taskType as TaskType,

    

totalUsedTasksCount: 0,
    
// Map API direction format to UI trainDirections format
trainDirections: apiRecipe.direction ? {
      
      // When API right is 'up', UI lowerbound (right) is 'upward'
lowerbound: apiRecipe.direction.right === 'up' ? 'upward' : 'downward',
      
      // When API left is 'up', UI upperbound (left) is 'upward'
upperbound: apiRecipe.direction.left === 'up' ? 'upward' : 'downward',
    } : undefined,
    
    
    updatedAt: apiRecipe.updated_time,
  };
}

// Type for paginated API response
interface PaginatedResponse<T> {
  results: T[];
  count?: number;
  next?: string | null;
  previous?: string | null;
}

/**
 * Convert API recipe list response to UI format
 */
export function parseAPIRecipeListToUI(
  apiResponse: APIRecipeResponse[] | PaginatedResponse<APIRecipeResponse>
): RecipeResponse[] {
  // Handle paginated response
  if ('results' in apiResponse && Array.isArray(apiResponse.results)) {
    return apiResponse.results.map(parseAPIRecipeToUI);
  }

  // Handle direct array response
  if (Array.isArray(apiResponse)) {
    return apiResponse.map(parseAPIRecipeToUI);
  }

  return [];
}
