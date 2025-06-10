import type { APIRecipeResponse, RecipeResponse } from './validator/recipe';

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

/**
 * Convert API recipe response to UI recipe format
 */
export function parseAPIRecipeToUI(apiRecipe: APIRecipeResponse): RecipeResponse {
  console.log('=== Parsing API Recipe ===', apiRecipe);
  
  // Parse polygons - it might be an array with a JSON string, or a direct object
  let polygonsData: any = null;
  if (apiRecipe.polygons) {
    try {
      // Handle array format from API
      if (Array.isArray(apiRecipe.polygons) && apiRecipe.polygons.length > 0) {
        const firstItem = apiRecipe.polygons[0];
        polygonsData = typeof firstItem === 'string' 
          ? JSON.parse(firstItem)
          : firstItem;
      } else if (typeof apiRecipe.polygons === 'string') {
        polygonsData = JSON.parse(apiRecipe.polygons);
      } else {
        polygonsData = apiRecipe.polygons;
      }
      console.log('Parsed polygons:', polygonsData);
    } catch (error) {
      console.error('Failed to parse polygons:', error);
    }
  }

  // Extract regions from polygons
  const regions = [];
  const connections = [];
  
  if (polygonsData?.polygons) {
    regions.push(...polygonsData.polygons.map((polygon: any, index: number) => ({
      id: polygon.id,
      name: polygon.name || '',
      points: polygon.points,
      type: 'areaOfInterest' as const,
      color: polygon.color || getDefaultRegionColor(index),
    })));
  }
  
  if (polygonsData?.routes) {
    connections.push(...polygonsData.routes.map((route: any, index: number) => ({
      id: `conn-${index}`,
      sourceId: route.from,
      destinationId: route.to,
    })));
  }

  // Convert ROI array to object
  let roi = undefined;
  if (apiRecipe.roi) {
    // Handle array format from API
    let roiArray = apiRecipe.roi;
    if (Array.isArray(roiArray) && roiArray.length > 0 && typeof roiArray[0] === 'string') {
      // If it's an array of string, parse the first item
      try {
        roiArray = JSON.parse(roiArray[0]);
      } catch (error) {
        console.error('Failed to parse ROI:', error);
      }
    }
    
    if (Array.isArray(roiArray) && roiArray.length === 4) {
      roi = {
        x1: roiArray[0],
        y1: roiArray[1],
        x2: roiArray[2],
        y2: roiArray[3],
      };
    }
  }

  // Map labels to model config
  const modelConfig = {
    id: apiRecipe.modelops_id.toString(),
    name: `Model ${apiRecipe.modelops_id}`,
    type: 'object_detection',
    version: 'v1.0.0',
    size: '0 MB',
    labels: apiRecipe.labels.map((label, index) => ({
      id: index.toString(),
      name: label.label,
      color: label.color,
      confidence: label.confidence,
      enabled: true,
      areaThreshold: label.area_threshold || 0,
      area_threshold: label.area_threshold || 0,
      widthThreshold: label.width_threshold,
      width_threshold: label.width_threshold,
      heightThreshold: label.height_threshold,
      height_threshold: label.height_threshold,
    })),
  };

  // Map kind to taskType
  const taskType = apiRecipe.kind === 'train' ? 'trainDetection' : 'trafficStatistics';

  // Map sub_type to roadType
  let roadType = undefined;
  if (apiRecipe.sub_type === 'cross') {
    roadType = 'crossroads';
  } else if (apiRecipe.sub_type === 't') {
    roadType = 'tJunction';
  } else if (apiRecipe.sub_type === 'general') {
    roadType = 'straight';
  }

  // Handle frame URL - convert external URLs to use our proxy
  let frameUrl = apiRecipe.frame;
  if (frameUrl) {
    // Check if it's an external URL that needs to be proxied
    if (frameUrl.includes('winedge-v/api/v1/images')) {
      // Extract the path after winedge-v/api/v1
      const match = frameUrl.match(/winedge-v\/api\/v1(.+)/);
      if (match) {
        // Use our proxy path
        frameUrl = `/api/v1${match[1]}`;
        console.log('Converted image URL to proxy:', frameUrl);
      }
    } else if (!frameUrl.startsWith('http')) {
      // If it's a relative URL, prepend the API base URL
      const apiBaseUrl = window.location.origin;
      frameUrl = `${apiBaseUrl}${frameUrl.startsWith('/') ? '' : '/'}${frameUrl}`;
    }
  }

  // Generate a name based on task type and ID
  const recipeName = apiRecipe.description || 
    (apiRecipe.kind === 'train' ? `Train Detection Recipe ${apiRecipe.id}` : `Traffic Statistics Recipe ${apiRecipe.id}`);

  return {
    id: apiRecipe.id.toString(),
    name: recipeName,
    description: apiRecipe.description || '',
    status: 'active',
    taskType,
    modelId: apiRecipe.modelops_id.toString(),
    modelConfig,
    confidenceThreshold: apiRecipe.labels[0]?.confidence || 0.75,
    classFilter: apiRecipe.labels.map(l => l.label),
    regions,
    connections: connections.length > 0 ? connections : undefined,
    roadType,
    roi,
    extractedFrame: frameUrl,
    frameImageUrl: frameUrl, // Use the frame URL directly for display
    frameWidth: 600, // Default canvas width
    frameHeight: 400, // Default canvas height
    createdAt: apiRecipe.created_time || new Date().toISOString(),
    updatedAt: apiRecipe.updated_time,
    // Add task count fields for table display
    activeUsedTasksCount: 0,
    totalUsedTasksCount: 0,
  };
}

/**
 * Convert API recipe list response to UI format
 */
export function parseAPIRecipeListToUI(apiResponse: any): RecipeResponse[] {
  // Handle paginated response
  if (apiResponse.results && Array.isArray(apiResponse.results)) {
    return apiResponse.results.map(parseAPIRecipeToUI);
  }
  
  // Handle direct array response
  if (Array.isArray(apiResponse)) {
    return apiResponse.map(parseAPIRecipeToUI);
  }
  
  return [];
}