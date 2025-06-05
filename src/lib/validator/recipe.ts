import type { TFunction } from "i18next";
import z from "zod";

// Maximum video file size: 500MB
const MAX_VIDEO_FILE_SIZE = 500 * 1024 * 1024;
const ACCEPTED_VIDEO_TYPES = [
  "video/mp4",
  "video/webm",
  "video/ogg",
  "video/quicktime",
];

// Base schemas
export const taskTypeSchema = z.enum([
  "trafficStatistics",
  "trainDetection",
]);

export const regionTypeSchema = z.enum([
  "countLine",
  "areaOfInterest",
  "exclusionZone",
]);

export const roadTypeSchema = z.enum([
  "straight",
  "tJunction",
  "crossroads",
]);

export const directionSchema = z.enum([
  "northToSouth", 
  "southToNorth",
  "eastToWest",
  "westToEast",
  "northEastToSouthWest",
  "southWestToNorthEast",
  "northWestToSouthEast",
  "southEastToNorthWest",
]);

export const recipeStatusSchema = z.enum(["active", "inactive", "error"]);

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

// Model config schema
export const modelConfigSchema = z.object({
  id: z.string(),
  labels: z.array(modelLabelSchema),
  name: z.string(),
  size: z.string(),
  type: z.string(),
  version: z.string(),
});

export function createVideoValidationSchema(t: TFunction) {
  return z.object({
    file: z
      .instanceof(File)
      .refine((file) => file.size <= MAX_VIDEO_FILE_SIZE, {
        message: t("recipes:validation.fileSize", {
          max: "500MB",
        }),
      })
      .refine((file) => ACCEPTED_VIDEO_TYPES.includes(file.type), {
        message: t("recipes:validation.fileType"),
      }),
  });
}

export type VideoValidation = z.infer<
  ReturnType<typeof createVideoValidationSchema>
>;

export function createRecipeValidationSchema(t: TFunction) {
  return z.object({
    
    
classFilter: z.array(z.string()).optional(),

    
    


confidenceThreshold: z
      .number()
      .min(0.1, { message: t("recipes:validation.confidenceRange") })
      .max(1.0, { message: t("recipes:validation.confidenceRange") }),
    



description: z.string().optional(),
    



// Model Configuration
modelId: z.string({
      required_error: t("recipes:validation.modelRequired"),
    }),

    
    



// Recipe Information
name: z.string(),

    
    



// Regions must have at least one region
regions: z
      .array(
        z.object({
          id: z.string(),
          name: z
            .string()
            .min(1, { message: t("recipes:validation.required") }),
          points: z
            .array(z.object({ x: z.number(), y: z.number() }))
            .min(3, { message: t("recipes:validation.invalidRegion") }),
          type: regionTypeSchema,
        })
      )
      .min(1, { message: t("recipes:validation.regionRequired") }),
    



// Task Type
taskType: taskTypeSchema,
    



useSampleVideo: z.boolean().optional(),

    
    


videoFile: z
      .instanceof(File)
      .optional()
      .refine((file) => !file || file.size <= MAX_VIDEO_FILE_SIZE, {
        message: t("recipes:validation.fileSize", { max: "500MB" }),
      })
      .refine((file) => !file || ACCEPTED_VIDEO_TYPES.includes(file.type), {
        message: t("recipes:validation.fileType"),
      }),
    
// Video
videoId: z.string().optional(),
  });
}

// Using type from types file instead of inferring
export type RecipeFormValues = z.infer<
  ReturnType<typeof createRecipeValidationSchema>
>;

// Recipe Response Type - based on API structure
export const recipeSchema = z.object({
  classFilter: z.array(z.string()).optional(),
  // Detection settings
confidenceThreshold: z.number(),
  
connections: z.array(connectionSchema).optional(),
  
createdAt: z.string(),
  
description: z.string().optional(),
  
enableTracking: z.boolean().optional(),
  

extractedFrame: z.string().optional(),
  
  
  


extractedFrameTime: z.number().optional(),
  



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
roi: z.object({
    x1: z.number(),
    x2: z.number(),
    y1: z.number(),
    y2: z.number(),
  }).optional(),
  
  
  






// Sample frame for visualization
sampleFrame: z.string().optional(),
  







status: recipeStatusSchema,
  





taskType: taskTypeSchema,
  




updatedAt: z.string().optional(),
  
  
  

// Video info
videoId: z.string().optional(),
  
  
  videoName: z.string().optional(),
});

export type RecipeResponse = z.infer<typeof recipeSchema>;

export const recipesListSchema = z.array(recipeSchema);
export type RecipesListResponse = z.infer<typeof recipesListSchema>;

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
