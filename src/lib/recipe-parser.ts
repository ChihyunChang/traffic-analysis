import { getProxiedImageUrl } from './utils/image-proxy';
import type { APIRecipeResponse, Point, RecipeResponse, RoadType, TaskType } from './validator/recipe';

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
  
  // Check if annotations contains intersection data (routes and polygons)
  if (apiRecipe.annotations && typeof apiRecipe.annotations === 'object' && !Array.isArray(apiRecipe.annotations)) {
    const annotationsObj = apiRecipe.annotations as any;
    if ('routes' in annotationsObj || 'polygons' in annotationsObj) {
      polygonsData = {
        routes: annotationsObj.routes || [],
        polygons: annotationsObj.polygons || []
      };
    }
  } else if (apiRecipe.polygons) {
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
      // Failed to parse polygons
    }
  }

  // Extract regions from polygons or train annotations
  const regions = [];
  const connections = [];

  // Convert ROI array to object or points to ROI (declare roi early to avoid usage before declaration)
  let roi: { x1: number; y1: number; x2: number; y2: number } | undefined = undefined;

  // Check if this is a train detection recipe with annotations
  const isTrainDetection = apiRecipe.recipe_kind?.startsWith('train_detection') || apiRecipe.kind === 'train';
  // Check if this is traffic statistics based on recipe_kind or other indicators
  const isTrafficStatistics = apiRecipe.recipe_kind?.startsWith('traffic_statistics') || 
                             (!apiRecipe.recipe_kind && !apiRecipe.kind && apiRecipe.params && Array.isArray(apiRecipe.params));
  
  
  if (isTrainDetection && apiRecipe.annotations) {
    // Handle both array and object formats for train detection annotations
    let annotation: any = null;
    
    if (Array.isArray(apiRecipe.annotations) && apiRecipe.annotations.length > 0) {
      annotation = apiRecipe.annotations[0];
    } else if (typeof apiRecipe.annotations === 'object' && 'points' in apiRecipe.annotations) {
      // Handle single object format
      annotation = apiRecipe.annotations;
    }
    
    
    if (annotation && annotation.points && annotation.points.length >= 3) {
      const region = {
        color: getDefaultRegionColor(0),
        id: 'train-detection-region',
        name: 'Detection Area',
        points: annotation.points,
        type: 'countLine' as const,
      };
      regions.push(region);
    }
  } else if (polygonsData?.polygons) {
    // For intersection recipes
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
  
  // Need to process ROI here before using it
  // Check if params is a 4-element array (legacy ROI format)
  if (apiRecipe.params && Array.isArray(apiRecipe.params) && apiRecipe.params.length === 4) {
    // Legacy format: params as [x1, y1, x2, y2]
    roi = {
      x1: apiRecipe.params[0],
      y1: apiRecipe.params[1],
      x2: apiRecipe.params[2],
      y2: apiRecipe.params[3],
    };
  }
  
  if (isTrafficStatistics && roi && regions.length === 0) {
    // For legacy traffic statistics with ROI but no regions, create a region from ROI
    regions.push({
      color: getDefaultRegionColor(0),
      id: 'traffic-region-1',
      name: 'Traffic Zone',
      points: [
        { x: roi.x1, y: roi.y1 },
        { x: roi.x2, y: roi.y1 },
        { x: roi.x2, y: roi.y2 },
        { x: roi.x1, y: roi.y2 },
      ],
      type: 'areaOfInterest' as const,
    });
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
  
  // Process annotations for ROI if not already set
  if (!roi && apiRecipe.annotations) {
    // Try new annotations format first (OpenAPI spec)
    let annotation: any = null;
    
    // Handle both array and object formats
    if (Array.isArray(apiRecipe.annotations) && apiRecipe.annotations.length > 0) {
      annotation = apiRecipe.annotations[0];
    } else if (typeof apiRecipe.annotations === 'object' && 'points' in apiRecipe.annotations) {
      annotation = apiRecipe.annotations;
    }
    
    if (annotation && annotation.points && annotation.points.length >= 3) {
      // Convert points array to ROI object
      // Find min/max x and y values to create bounding box
      const xValues = annotation.points.map((p: Point) => p.x);
      const yValues = annotation.points.map((p: Point) => p.y);
      roi = {
        x1: Math.min(...xValues),
        x2: Math.max(...xValues),
        y1: Math.min(...yValues),
        y2: Math.max(...yValues),
      };
    }
  } else if (apiRecipe.points && apiRecipe.points.length === 4) {
    // Legacy format: convert points array to ROI object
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
  const labels = apiRecipe.labels || [];
  const modelConfig = {
    confidence: labels[0]?.confidence || 0.75,
    labels: labels.map((label, index) => ({
      areaThreshold: label.area_threshold || 0,
      color: label.color || '#FF6B6B', // Default color if missing
      confidence: label.confidence || 0.75,
      enabled: true, // These are the enabled labels from the recipe
      heightThreshold: label.height_threshold || 0,
      id: `label_${index}`,
      name: label.label,
      widthThreshold: label.width_threshold || 0,
    })),
    modelId: apiRecipe.modelops_id.toString(),
  };

  // Map API recipe_kind to proper task type format (OpenAPI spec)
  let taskType: string;
  if (apiRecipe.recipe_kind && apiRecipe.recipe_kind !== null) {
    // Use recipe_kind from OpenAPI spec directly
    taskType = apiRecipe.recipe_kind;
  } else if (isTrafficStatistics) {
    // Default to straight road for legacy traffic statistics
    taskType = 'traffic_statistics_straight_road';
  } else if (apiRecipe.kind === 'train') {
    // Legacy fallback for older API responses
    const trainSubtype = (apiRecipe as APIRecipeResponse & { train_subtype?: string }).train_subtype || 'tra'; // default to TRA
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
  // Check if it's a traffic statistics task (either by recipe_kind or legacy kind)
  const isTrafficTask = (apiRecipe.recipe_kind && apiRecipe.recipe_kind !== null && apiRecipe.recipe_kind.startsWith('traffic_statistics')) || 
                       (apiRecipe.kind && apiRecipe.kind !== 'train');
  
  if (isTrafficTask) {
    if (apiRecipe.sub_type === 'cross' || taskType.includes('intersection')) {
      roadType = 'crossroads';
    } else if (apiRecipe.sub_type === 't' || taskType.includes('t_junction')) {
      roadType = 'tJunction';
    } else {
      roadType = 'straight';
    }
  }

  // Handle frame URL - use proxy if needed
  const frameUrl = apiRecipe.frame ? getProxiedImageUrl(apiRecipe.frame) : undefined;

  // Use name field if available, otherwise fall back to description or generate default
  const recipeName =
    apiRecipe.name ||
    apiRecipe.description ||
    (() => {
      // Use recipe_kind for more specific naming if available
      if (apiRecipe.recipe_kind) {
        if (apiRecipe.recipe_kind.startsWith('train_detection')) {
          return `Train Detection Recipe ${apiRecipe.id}`;
        } else if (apiRecipe.recipe_kind.startsWith('traffic_statistics')) {
          return `Traffic Statistics Recipe ${apiRecipe.id}`;
        }
      }
      // Legacy fallback
      return apiRecipe.kind === 'train'
        ? `Train Detection Recipe ${apiRecipe.id}`
        : `Traffic Statistics Recipe ${apiRecipe.id}`;
    })();

  
  const result = {
    // Add task count fields for table display
    activeUsedTasksCount: 0,

    classFilter: labels.map((l) => l.label),

    confidenceThreshold: labels[0]?.confidence || 0.75,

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

    
    status: 'active' as const,

    

taskType: taskType as TaskType,

    

totalUsedTasksCount: 0,
    
// Map API direction format to UI trainDirections format
    // Check both new annotations format and legacy direction field
    trainDirections: (() => {
      // Try new annotations format first (OpenAPI spec)
      if (apiRecipe.annotations) {
        let annotation: any = null;
        
        // Handle both array and object formats
        if (Array.isArray(apiRecipe.annotations) && apiRecipe.annotations.length > 0) {
          annotation = apiRecipe.annotations[0];
        } else if (typeof apiRecipe.annotations === 'object' && 'direction' in apiRecipe.annotations) {
          annotation = apiRecipe.annotations;
        }
        
        if (annotation && annotation.direction) {
          return {
            // When API right is 'up', UI lowerbound (right) is 'upward'
            lowerbound: annotation.direction.right === 'up' ? ('upward' as const) : ('downward' as const),
            // When API left is 'up', UI upperbound (left) is 'upward'  
            upperbound: annotation.direction.left === 'up' ? ('upward' as const) : ('downward' as const),
          };
        }
      }
      // Fallback to legacy direction field
      if (apiRecipe.direction) {
        return {
          lowerbound: apiRecipe.direction.right === 'up' ? ('upward' as const) : ('downward' as const),
          upperbound: apiRecipe.direction.left === 'up' ? ('upward' as const) : ('downward' as const),
        };
      }
      return undefined;
    })(),
    
    
    updatedAt: apiRecipe.updated_time,
  };
  
  return result;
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
