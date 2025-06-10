import type { APIRecipeResponse, RecipeResponse } from './validator/recipe';

/**
 * Convert API recipe response to UI recipe format
 */
export function parseAPIRecipeToUI(apiRecipe: APIRecipeResponse): RecipeResponse {
  // Parse polygons if it's a string
  let polygonsData: any = null;
  if (apiRecipe.polygons) {
    try {
      polygonsData = typeof apiRecipe.polygons === 'string' 
        ? JSON.parse(apiRecipe.polygons)
        : apiRecipe.polygons;
    } catch (error) {
      console.error('Failed to parse polygons:', error);
    }
  }

  // Extract regions from polygons
  const regions = [];
  const connections = [];
  
  if (polygonsData?.polygons) {
    regions.push(...polygonsData.polygons.map((polygon: any) => ({
      id: polygon.id,
      name: polygon.name || '',
      points: polygon.points,
      type: 'areaOfInterest' as const,
      color: polygon.color,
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
  if (apiRecipe.roi && apiRecipe.roi.length === 4) {
    roi = {
      x1: apiRecipe.roi[0],
      y1: apiRecipe.roi[1],
      x2: apiRecipe.roi[2],
      y2: apiRecipe.roi[3],
    };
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

  return {
    id: apiRecipe.id.toString(),
    name: apiRecipe.description || `Recipe ${apiRecipe.id}`,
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
    extractedFrame: apiRecipe.frame,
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