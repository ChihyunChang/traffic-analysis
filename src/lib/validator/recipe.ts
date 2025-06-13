import type { TFunction } from 'i18next';
import z from 'zod';

// Maximum video file size: 500MB
const MAX_VIDEO_FILE_SIZE = 500 * 1024 * 1024;
const ACCEPTED_VIDEO_TYPES = ['video/mp4', 'video/webm', 'video/ogg', 'video/quicktime'];

// Base schemas - updated to match OpenAPI format
export const taskTypeSchema = z.enum([
  'traffic_statistics_straight_road',
  'traffic_statistics_intersection',
  'traffic_statistics_t_junction',
  'train_detection_tra',
  'train_detection_thsr',
  'train_detection_metro'
]);

// Recipe kind schema based on OpenAPI spec
export const recipeKindSchema = z.enum([
  'train_detection_tra',
  'train_detection_thsr', 
  'train_detection_metro',
  'traffic_statistics_straight_road',
  'traffic_statistics_intersection',
  'traffic_statistics_t_junction'
]);

export const regionTypeSchema = z.enum(['countLine', 'areaOfInterest', 'exclusionZone']);

export const roadTypeSchema = z.enum(['straight', 'tJunction', 'crossroads']);

export const directionSchema = z.enum([
  'northToSouth',
  'southToNorth',
  'eastToWest',
  'westToEast',
  'northEastToSouthWest',
  'southWestToNorthEast',
  'northWestToSouthEast',
  'southEastToNorthWest',
]);

export const recipeStatusSchema = z.enum(['active', 'inactive', 'error']);

// Point schema
export const pointSchema = z.object({
  x: z.number(),
  y: z.number(),
});

// Region schema
export const regionSchema = z.object({
  color: z.string().optional(),
  id: z.string(),
  name: z.string(),
  points: z.array(pointSchema),
  roadType: roadTypeSchema.optional(),
  type: regionTypeSchema,
});

// Connection schema
export const connectionSchema = z.object({
  destinationId: z.string(),
  id: z.string(),
  sourceId: z.string(),
});

// Model label schema
export const modelLabelSchema = z.object({
  areaThreshold: z.number().optional(),
  area_threshold: z.number().optional(),
  color: z.string(),
  confidence: z.number().optional(),
  enabled: z.boolean().optional(),
  heightThreshold: z.number().optional(),
  height_threshold: z.number().optional(),
  id: z.string(),
  name: z.string(),
  widthThreshold: z.number().optional(),
  width_threshold: z.number().optional(),
});

// Model config schema - for UI usage
export const modelConfigSchema = z.object({
  confidence: z.number(),
  labels: z.array(
    z.object({
      areaThreshold: z.number(),
      color: z.string(),
      confidence: z.number(),
      enabled: z.boolean().optional(),
      heightThreshold: z.number(),
      id: z.string(),
      name: z.string(),
      widthThreshold: z.number(),
    })
  ),
  modelId: z.string(),
});

export function createVideoValidationSchema(t: TFunction) {
  return z.object({
    file: z
      .instanceof(File)
      .refine((file) => file.size <= MAX_VIDEO_FILE_SIZE, {
        message: t('recipes:validation.fileSize', {
          max: '500MB',
        }),
      })
      .refine((file) => ACCEPTED_VIDEO_TYPES.includes(file.type), {
        message: t('recipes:validation.fileType'),
      }),
  });
}

export type VideoValidation = z.infer<ReturnType<typeof createVideoValidationSchema>>;

export function createRecipeValidationSchema(t: TFunction) {
  return z.object({
    classFilter: z.array(z.string()).optional(),

    confidenceThreshold: z
      .number()
      .min(0.1, { message: t('recipes:validation.confidenceRange') })
      .max(1.0, { message: t('recipes:validation.confidenceRange') }),

    description: z.string().optional(),

    // Model Configuration
    modelId: z.string({
      required_error: t('recipes:validation.modelRequired'),
    }),

    // Recipe Information
    name: z.string(),

    // Regions must have at least one region
    regions: z
      .array(
        z.object({
          id: z.string(),
          name: z.string().min(1, { message: t('recipes:validation.required') }),
          points: z
            .array(z.object({ x: z.number(), y: z.number() }))
            .min(3, { message: t('recipes:validation.invalidRegion') }),
          type: regionTypeSchema,
        })
      )
      .min(1, { message: t('recipes:validation.regionRequired') }),

    // Task Type
    taskType: taskTypeSchema,

    useSampleVideo: z.boolean().optional(),

    videoFile: z
      .instanceof(File)
      .optional()
      .refine((file) => !file || file.size <= MAX_VIDEO_FILE_SIZE, {
        message: t('recipes:validation.fileSize', { max: '500MB' }),
      })
      .refine((file) => !file || ACCEPTED_VIDEO_TYPES.includes(file.type), {
        message: t('recipes:validation.fileType'),
      }),

    // Video
    videoId: z.string().optional(),
  });
}

// Using type from types file instead of inferring
export type RecipeFormValues = z.infer<ReturnType<typeof createRecipeValidationSchema>>;

// API Recipe Schema - matches the OpenAPI specification
export const apiRecipeSchema = z.object({
  // Recipe name field
  name: z.string().optional(),
  
  // Annotations field - can be for train detection or intersection
  // Can be null, undefined, a single object, an array, or intersection-specific structure
  annotations: z.union([
    z.null(),
    z.undefined(),
    // Single annotation object (train detection)
    z.object({
      direction: z.object({
        left: z.enum(['up', 'down']),
        right: z.enum(['up', 'down']),
      }),
      points: z.array(pointSchema),
    }),
    // Array of annotations (train detection)
    z.array(
      z.object({
        direction: z.object({
          left: z.enum(['up', 'down']),
          right: z.enum(['up', 'down']),
        }),
        points: z.array(pointSchema),
      })
    ),
    // Intersection annotations structure
    z.object({
      routes: z.array(
        z.object({
          from: z.string(),
          to: z.string(),
        })
      ).optional(),
      polygons: z.array(
        z.object({
          id: z.string(),
          name: z.string(),
          points: z.array(pointSchema),
        })
      ).optional(),
    })
  ]).optional(),
  
created_time: z.string().optional(),
  
created_user: z
    .object({
      id: z.string(),
      username: z.string(),
    })
    .optional(),

  
created_user_id: z.string().optional(),

  
  

description: z.string().nullable().optional(),

  
  


direction: z.object({
    left: z.enum(['up', 'down']),
    right: z.enum(['up', 'down']),
  }).optional(),

  



frame: z.string().optional(),

  




// URL to the frame image
id: z.union([z.string(), z.number()]), 

  




// Legacy fields for backward compatibility
kind: z.string().optional(),

  
  




labels: z.array(
    z.object({
      area_threshold: z.number().optional(),
      color: z.string().optional(),
      confidence: z.number().optional(),
      height_threshold: z.number().optional(),
      label: z.string(),
      width_threshold: z.number().optional(),
    })
  ).optional().default([]),

  
  



// Model operations ID
modelops_id: z.union([z.number(), z.string()]).transform(val => typeof val === 'string' ? parseInt(val, 10) : val),

  
  

points: z.array(pointSchema).optional(),
  
// Polygons field for intersection
polygons: z.any().nullable().optional(),
  // Recipe kind field from OpenAPI spec - be more flexible
recipe_kind: z.string().nullable().optional(),
  
  // ROI field - [x1, y1, x2, y2] for train
roi: z.array(z.number()).nullable().optional(),

  sub_type: z.enum(['cross', 't', 'general']).nullable().optional(),
  updated_time: z.string().optional(),
  
  // Parameters field - can be object or array (legacy)
  params: z.union([
    z.object({
      frame_step: z.number().optional(),
      determination_method: z.enum(['center', 'bottom_center']).optional(),
    }),
    z.array(z.any()), // Legacy format - accept any array
  ]).nullable().optional(),
});

// UI Recipe Schema - what we use in the frontend
export const recipeSchema = z.object({
  // Task counts
  activeUsedTasksCount: z.number(),

  classFilter: z.array(z.string()).optional(),

  // Detection settings
  confidenceThreshold: z.number(),

  connections: z.array(connectionSchema).optional(),

  // Timestamps
  createdAt: z.string(),

  // Creator info
  createdBy: z
    .object({
      id: z.string(),
      username: z.string(),
    })
    .optional(),

  description: z.string().optional(),

  enableTracking: z.boolean().optional(),

  // Frame data
  extractedFrame: z.string().optional(),

  extractedFrameTime: z.number().optional(),

  // Basic info
  id: z.string(),

  inferenceStep: z.number().optional(),

  modelConfig: modelConfigSchema.optional(),

  // Model configuration
  modelId: z.string(),

  modelName: z.string().optional(),

  name: z.string(),

  // Regions and connections
  regions: z.array(regionSchema),

  // Road type for intersection
  roadType: roadTypeSchema.optional(),

  // ROI for train detection
  roi: z
    .object({
      x1: z.number(),
      x2: z.number(),
      y1: z.number(),
      y2: z.number(),
    })
    .optional(),
    
  
  sampleFrame: z.string().optional(),

  
status: recipeStatusSchema,

  
taskType: taskTypeSchema,

  
totalUsedTasksCount: z.number(),

  // Train directions for train detection
trainDirections: z
    .object({
      lowerbound: z.enum(['upward', 'downward']),
      upperbound: z.enum(['upward', 'downward']),
    })
    .optional(),

  updatedAt: z.string().optional(),

  // Video info
  videoId: z.string().optional(),
  videoName: z.string().optional(),
});

export type APIRecipeResponse = z.infer<typeof apiRecipeSchema>;
export type RecipeResponse = z.infer<typeof recipeSchema>;

export const apiRecipesListSchema = z.array(apiRecipeSchema);
export const recipesListSchema = z.array(recipeSchema);

export type APIRecipesListResponse = z.infer<typeof apiRecipesListSchema>;
export type RecipesListResponse = z.infer<typeof recipesListSchema>;

// API Request types based on OpenAPI spec
export interface CreateRecipeRequest {
  recipe_kind: string; // Updated to match OpenAPI spec
  modelops_id: number; // Model operations ID
  labels: string; // JSON string array of labels
  frame: File; // Binary file
  description?: string;
  annotations?: string; // JSON string for train detection (if train)
}

// Update Recipe Request Schema - based on OpenAPI PATCH endpoint
export const updateRecipeRequestSchema = z.object({
  name: z.string().optional(),
  description: z.string().optional(),
  
  labels: z
    .array(
      z.object({
        area_threshold: z.number(),
        color: z.string(),
        confidence: z.number(),
        height_threshold: z.number(),
        label: z.string(),
        width_threshold: z.number(),
        categorize: z.string().optional(), // For special vehicle categorization
      })
    )
    .optional(),
  
  // Annotations field - different structure for train vs intersection
  annotations: z.union([
    // Train detection format
    z.object({
      points: z.array(pointSchema),
      direction: z.object({
        left: z.enum(['up', 'down']),
        right: z.enum(['up', 'down']),
      }),
    }),
    // Intersection format
    z.object({
      regions: z.array(
        z.object({
          id: z.string(),
          name: z.string(),
          points: z.array(pointSchema),
        })
      ),
      routes: z.array(
        z.object({
          from: z.string(),
          to: z.string(),
        })
      ),
    }),
  ]).optional(),
  
  // Parameters field
  params: z.object({
    frame_step: z.number().optional(),
    determination_method: z.enum(['center', 'bottom_center']).optional(),
  }).optional(),
});

export type UpdateRecipeRequest = z.infer<typeof updateRecipeRequestSchema>;

// Export all type aliases for convenience
export type TaskType = z.infer<typeof taskTypeSchema>;
export type RegionType = z.infer<typeof regionTypeSchema>;
export type RoadType = z.infer<typeof roadTypeSchema>;
export type RecipeStatus = z.infer<typeof recipeStatusSchema>;
export type Point = z.infer<typeof pointSchema>;
export type Region = z.infer<typeof regionSchema>;
export type Connection = z.infer<typeof connectionSchema>;
export type ModelLabel = z.infer<typeof modelLabelSchema>;
export type ModelConfig = z.infer<typeof modelConfigSchema>;
