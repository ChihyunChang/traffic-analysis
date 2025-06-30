import type {
  APIRecipeResponse,
  Point,
  RecipeResponse,
  RoadType,
  TaskType,
} from './validator/recipe';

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

// Type for parsed annotation data
interface AnnotationData {
  regions?: Array<{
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
  // Parse annotations data - only support annotations.regions structure
  let annotationData: AnnotationData | null = null;

  // Check if annotations contains intersection data (routes and regions)
  if (
    apiRecipe.annotations &&
    typeof apiRecipe.annotations === 'object' &&
    !Array.isArray(apiRecipe.annotations)
  ) {
    const annotationsObj = apiRecipe.annotations as {
      regions?: Array<{
        id: string;
        name: string;
        points: Array<{ x: number; y: number }>;
        color?: string;
      }>;
      routes?: Array<{
        from: string;
        to: string;
      }>;
    };
    if ('routes' in annotationsObj || 'regions' in annotationsObj) {
      annotationData = {
        regions: annotationsObj.regions || [],
        routes: annotationsObj.routes || [],
      };
    }
  }

  // Extract regions from polygons or train annotations
  const regions = [];
  const connections = [];

  // Points array for train detection
  let points: Array<{ x: number; y: number }> | undefined = undefined;

  // Check if this is a train detection recipe with annotations
  const isTrainDetection =
    apiRecipe.recipe_kind?.startsWith('train_detection') || apiRecipe.kind === 'train';
  // Check if this is traffic statistics based on recipe_kind or other indicators
  const isTrafficStatistics =
    apiRecipe.recipe_kind?.startsWith('traffic_statistics') ||
    (!apiRecipe.recipe_kind &&
      !apiRecipe.kind &&
      apiRecipe.params &&
      Array.isArray(apiRecipe.params));

  if (isTrainDetection && apiRecipe.annotations) {
    // Handle both array and object formats for train detection annotations
    let annotation: {
      direction?: {
        left: 'up' | 'down';
        right: 'up' | 'down';
      };
      points: Point[];
      color?: string;
    } | null = null;

    if (Array.isArray(apiRecipe.annotations) && apiRecipe.annotations.length > 0) {
      annotation = apiRecipe.annotations[0];
    } else if (typeof apiRecipe.annotations === 'object' && 'points' in apiRecipe.annotations) {
      // Handle single object format
      annotation = apiRecipe.annotations;
    }

    if (annotation && annotation.points && annotation.points.length >= 3) {
      // Check if color might be at recipe level or in annotation for train detection
      const regionColor = annotation.color || apiRecipe.color || getDefaultRegionColor(0);
      
      const region = {
        color: regionColor,
        id: 'train-detection-region',
        name: 'Detection Area', // This will be translated in the UI
        points: annotation.points,
      };
      regions.push(region);
    }
  } else if (annotationData?.regions) {
    // For intersection recipes
    regions.push(
      ...annotationData.regions.map((region, index) => ({
        color: region.color || getDefaultRegionColor(index),
        id: region.id,
        name: region.name || '',
        points: region.points,
      }))
    );
  }

  // Need to process points here before using it
  // Check if params is a 4-element array (legacy ROI format)
  if (apiRecipe.params && Array.isArray(apiRecipe.params) && apiRecipe.params.length === 4) {
    // Legacy format: params as [x1, y1, x2, y2]
    points = [
      { x: apiRecipe.params[0], y: apiRecipe.params[1] },
      { x: apiRecipe.params[2], y: apiRecipe.params[1] },
      { x: apiRecipe.params[2], y: apiRecipe.params[3] },
      { x: apiRecipe.params[0], y: apiRecipe.params[3] },
    ];
  }

  if (isTrafficStatistics && points && points.length >= 3 && regions.length === 0) {
    // For legacy traffic statistics with points but no regions, create a region from points
    regions.push({
      color: getDefaultRegionColor(0),
      id: 'traffic-region-1',
      name: 'Traffic Zone',
      points: points,
    });
  }

  if (annotationData?.routes) {
    connections.push(
      ...annotationData.routes.map((route, index) => ({
        destinationId: route.to,
        id: `conn-${index}`,
        sourceId: route.from,
      }))
    );
  }

  // Process annotations for points if not already set
  if (!points && apiRecipe.annotations) {
    // Try new annotations format first (OpenAPI spec)
    let annotation: {
      direction?: {
        left: 'up' | 'down';
        right: 'up' | 'down';
      };
      points: Point[];
    } | null = null;

    // Handle both array and object formats
    if (Array.isArray(apiRecipe.annotations) && apiRecipe.annotations.length > 0) {
      annotation = apiRecipe.annotations[0];
    } else if (typeof apiRecipe.annotations === 'object' && 'points' in apiRecipe.annotations) {
      annotation = apiRecipe.annotations;
    }

    if (annotation && annotation.points && annotation.points.length >= 3) {
      // Use points directly
      points = annotation.points;
    }
  } else if (apiRecipe.points && apiRecipe.points.length >= 3) {
    // Direct points from API
    points = apiRecipe.points;
  } else if (apiRecipe.roi) {
    // Legacy format: Convert ROI to points
    const roiArray = apiRecipe.roi;

    if (Array.isArray(roiArray) && roiArray.length === 4) {
      // Convert [x1, y1, x2, y2] to points array
      points = [
        { x: roiArray[0], y: roiArray[1] },
        { x: roiArray[2], y: roiArray[1] },
        { x: roiArray[2], y: roiArray[3] },
        { x: roiArray[0], y: roiArray[3] },
      ];
    }
  }

  // Map labels to model config - using new UI-focused structure
  // Note: The API only returns labels that are enabled in the recipe
  // We'll need to merge with all model labels later to show disabled ones
  // Use model.labels if available (newer API format), otherwise fall back to root-level labels
  const labels = apiRecipe.model?.labels || apiRecipe.labels || [];
  
  // Extract model ID logic to avoid nested ternary
  let modelId: string;
  if (apiRecipe.model?.model_id) {
    modelId = apiRecipe.model.model_id.toString();
  } else if (apiRecipe.modelops_id) {
    modelId = apiRecipe.modelops_id.toString();
  } else {
    modelId = '0';
  }
  
  const modelConfig = {
    confidence: labels[0]?.confidence || 0.75,
    id: modelId,
    labels: labels.map((label, index) => {
      // Map vehicleCategory from categorize field
      let vehicleCategory: string | undefined;
      if (label.categorize === 'special_vehicle') {
        vehicleCategory = 'special';
      } else if (label.categorize === 'construction_vehicle') {
        vehicleCategory = 'construction';
      }

      return {
        areaThreshold: label.area_threshold || 0,
        color: label.color || '#FF6B6B', // Default color if missing
        confidence: label.confidence || 0.75,
        enabled: true, // These are the enabled labels from the recipe
        heightThreshold: label.height_threshold || 0,
        id: `label_${index}`,
        name: label.label,
        widthThreshold: label.width_threshold || 0,
        // Include categorize field if present
        ...(label.categorize && { categorize: label.categorize }),
        // Include vehicleCategory if mapped
        ...(vehicleCategory && { vehicleCategory }),
      };
    }),
    modelId: modelId,
    name: apiRecipe.model?.model_name || '',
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
    const trainSubtype =
      (apiRecipe as APIRecipeResponse & { train_subtype?: string }).train_subtype || 'tra'; // default to TRA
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
  const isTrafficTask =
    (apiRecipe.recipe_kind &&
      apiRecipe.recipe_kind !== null &&
      apiRecipe.recipe_kind.startsWith('traffic_statistics')) ||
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

  // Handle frame URL - store the raw path from API
  // The useAuthenticatedImage hook will construct the proper URL when loading
  const frameUrl = apiRecipe.frame || undefined;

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
    activeUsedTasksCount: apiRecipe.task_active_count || 0,

    classFilter: labels.map((l) => l.label),

    confidenceThreshold: labels[0]?.confidence || 0.75,

    connections: connections.length > 0 ? connections : undefined,

    // Assume HD video frame height
    createdAt: apiRecipe.created_time || new Date().toISOString(),

    // Map creator info if available
    createdBy: apiRecipe.created_user,

    // Map description from API
    description: apiRecipe.description || '',

    extractedFrame: frameUrl,

    id: apiRecipe.id.toString(),

    modelConfig,

    modelId: modelId,

    name: recipeName,

    // Map params from API response - convert to UI format
params: (() => {
      if (!apiRecipe.params) return undefined;
      
      // If it's already in the new object format, return it
      if (typeof apiRecipe.params === 'object' && !Array.isArray(apiRecipe.params)) {
        return {
          determination_method: apiRecipe.params.determination_method,
          frame_step: apiRecipe.params.frame_step,
        };
      }
      
      // If it's the legacy array format or null, return undefined
      return undefined;
    })(),

    
points,

    
regions,

    
roadType,

    
status: 'active' as const,

    
taskType: taskType as TaskType,

    
    
    
totalUsedTasksCount: apiRecipe.task_count || 0,

    
// Map API direction format to UI trainDirections format
// Check both new annotations format and legacy direction field
trainDirections: (() => {
      // Try new annotations format first (OpenAPI spec)
      if (apiRecipe.annotations) {
        let annotation: {
          direction?: {
            left: 'up' | 'down';
            right: 'up' | 'down';
          };
          points: Point[];
        } | null = null;

        // Handle both array and object formats
        if (Array.isArray(apiRecipe.annotations) && apiRecipe.annotations.length > 0) {
          annotation = apiRecipe.annotations[0];
        } else if (
          typeof apiRecipe.annotations === 'object' &&
          'direction' in apiRecipe.annotations
        ) {
          annotation = apiRecipe.annotations;
        }

        if (annotation && annotation.direction) {
          return {
            // When API right is 'up', UI lowerbound (right) is 'upward'
            lowerbound:
              annotation.direction.right === 'up' ? ('upward' as const) : ('downward' as const),
            // When API left is 'up', UI upperbound (left) is 'upward'
            upperbound:
              annotation.direction.left === 'up' ? ('upward' as const) : ('downward' as const),
          };
        }
      }
      // Fallback to legacy direction field
      if (apiRecipe.direction) {
        return {
          lowerbound:
            apiRecipe.direction.right === 'up' ? ('upward' as const) : ('downward' as const),
          upperbound:
            apiRecipe.direction.left === 'up' ? ('upward' as const) : ('downward' as const),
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
