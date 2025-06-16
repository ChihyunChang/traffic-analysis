import { z } from 'zod';

// Maximum file size (500MB)
const MAX_FILE_SIZE = 500 * 1024 * 1024;

// Allowed file types
const ACCEPTED_FILE_TYPES = [
  'application/zip',
  'application/x-zip-compressed',
  'application/octet-stream',
];

// Allowed file extensions
const ACCEPTED_FILE_EXTENSIONS = ['.zip', '.onnx', '.pt', '.pth', '.bin', '.tflite'];

// Model file validation schema
export const modelFileSchema = z.object({
  name: z.string().min(1, 'File name is required'),
  size: z
    .number()
    .max(MAX_FILE_SIZE, `File size must be less than ${MAX_FILE_SIZE / (1024 * 1024)}MB`),
  type: z
    .string()
    .refine(
      (type) =>
        ACCEPTED_FILE_TYPES.includes(type) || ACCEPTED_FILE_TYPES.some((t) => type.startsWith(t)),
      {
        message: `File type must be one of: ${ACCEPTED_FILE_TYPES.join(', ')}`,
      }
    ),
});

// Validate file extension
export function validateFileExtension(fileName: string): boolean {
  const extension = fileName.substring(fileName.lastIndexOf('.')).toLowerCase();
  return ACCEPTED_FILE_EXTENSIONS.includes(extension);
}

// Validate model file
export function validateModelFile(file: File): void {
  try {
    // Validate file properties
    modelFileSchema.parse(file);

    // Check file extension
    if (!validateFileExtension(file.name)) {
      throw new Error(`File extension must be one of: ${ACCEPTED_FILE_EXTENSIONS.join(', ')}`);
    }
  } catch (error) {
    if (error instanceof z.ZodError) {
      throw new Error(error.errors[0].message);
    }
    throw error;
  }
}

// API Label schema (snake_case) - matches API structure from OpenAPI spec
export const apiLabelSchema = z.object({
  area_threshold: z.number().optional(),
  categorize: z.enum(['special_vehicle', 'construction_vehicle']).optional(),
  color: z.string(),
  
  confidence: z.number().min(0).max(1),

  // Optional based on API spec - not shown in PATCH example
enabled: z.boolean().optional(),

  height_threshold: z.number(),
  label: z.string(),
  width_threshold: z.number(),
});

// UI Label schema (camelCase) - for UI components
export const uiLabelSchema = z.object({
  areaThreshold: z.number(),
  categorize: z.enum(['special_vehicle', 'construction_vehicle']).optional(),
  color: z.string(),
  confidence: z.number().min(0).max(1),
  enabled: z.boolean().optional(),
  heightThreshold: z.number(),
  id: z.string().optional(),
  name: z.string(),
  vehicleCategory: z.string().optional(),
  widthThreshold: z.number(), // For storing user's category selection
});

// For backward compatibility during migration
export const labelSchema = apiLabelSchema.extend({
  areaThreshold: z.number().optional(),

  heightThreshold: z.number().optional(),

  // UI compatibility fields
  id: z.string().optional(),

  name: z.string().optional(),
  // Legacy camelCase fields for backward compatibility
  widthThreshold: z.number().optional(),
});

// Model schema based on OpenAPI spec
export const modelSchema = z.object({
  // Additional fields for UI compatibility
  created_time: z.string().optional(),
  created_user: z
    .object({
      id: z.string(),
      username: z.string(),
    })
    .optional(),

  description: z.string().optional(),

  file_name: z.string(),

  id: z.number(),

  
  
// Legacy fields for backward compatibility
kind: z.string().optional(), 
  

labels: z.array(labelSchema),
  
  // Correct field name from API with enum validation
  model_kind: z.enum(['train_detection', 'traffic_statistics']),
  
  model_name: z.string().min(1, 'Model name is required'),
  
  // Legacy field for backward compatibility only
  modle_kind: z.string().optional(), // Deprecated typo
  
  name: z.string().optional(),
  
  
  // Inference name from API
status: z.enum(['active', 'available', 'pending', 'failed', 'processing', 'error']).optional(),
  task: z.string().optional(), // Deprecated - use model_kind instead
  updated_time: z.string().optional(),
});

// Legacy model schema for backward compatibility
export const legacyModelSchema = z
  .object({
    createdAt: z.string().datetime(),
    description: z.string().optional(),
    error: z.string().optional(),
    fileName: z.string().optional(),
    format: z.string().optional(),
    id: z.string(),
    name: z.string().min(1, 'Model name is required'),
    parameters: z.record(z.string()).optional(),
    status: z.enum(['active', 'available', 'pending', 'failed', 'processing', 'error']),
    task: z.string().optional(),
    type: z.string(),
    uploadedAt: z.string().datetime().optional(),
    version: z.string().optional(),
  })
  .passthrough();

// Export types inferred from schemas - these are the source of truth
export type APIModelLabel = z.infer<typeof apiLabelSchema>;
export type UIModelLabel = z.infer<typeof uiLabelSchema>;
export type ModelLabel = z.infer<typeof labelSchema>; // For backward compatibility
export type Model = z.infer<typeof modelSchema>;

// Models list schema
export const modelsListSchema = z.array(modelSchema);
export type ModelsListSchema = z.infer<typeof modelsListSchema>;

// Model kind enumeration - single source of truth for valid values
export enum ModelKind {
  TrainDetection = 'train_detection',
  TrafficStatistics = 'traffic_statistics'
}

// Request/Response types for API - based on OpenAPI spec
export interface CreateModelRequest {
  name: string; // Required per OpenAPI spec
  model_kind: ModelKind; // Required: 'train_detection' or 'traffic_statistics'
  model_file: File; // Required per OpenAPI spec  
  model_id: number; // Required per OpenAPI spec
  model_name: string; // Required per OpenAPI spec
  file_name: string; // Required per OpenAPI spec
  labels: string; // Required per OpenAPI spec - JSON string of labels array
  licenses_id: string; // Required per OpenAPI spec
  description?: string; // Optional description field
}

// Update request for PATCH /models/{id} - based on OpenAPI spec
export interface UpdateModelRequest {
  labels?: APIModelLabel[]; // Must be API format for PATCH request
  name?: string; // Optional name update (based on OpenAPI example)
}

// UI Model Config (for compatibility with existing components)
export interface ModelConfig {
  id?: number | string;
  name: string;
  description?: string;
  created_time?: string;
  updated_time?: string;
  kind: ModelKind | string; // Accept both enum and string for flexibility
  algorithm?: {
    id: number;
    hyperparameter: Record<string, unknown>;
  };
  deployment?: {
    name: string;
    vendor: string;
  };
  labels: UIModelLabel[];
  fileName?: string;
  modelId?: number; // For model ID from parsed file
  licensesId?: string; // License ID for model creation
}

export interface ModelParseResult {
  success: boolean;
  config?: ModelConfig;
  error?: string;
  labelFile?: string[];
}

// Conversion functions between UI and API formats
export function toAPILabel(uiLabel: UIModelLabel): APIModelLabel {
  // Map vehicleCategory to API's categorize field
  let categorize: 'special_vehicle' | 'construction_vehicle' | undefined;
  if (uiLabel.vehicleCategory === 'special') {
    categorize = 'special_vehicle';
  } else if (uiLabel.vehicleCategory === 'construction') {
    categorize = 'construction_vehicle';
  }

  return {
    area_threshold: uiLabel.areaThreshold,
    color: uiLabel.color,
    confidence: uiLabel.confidence,
    // Include area_threshold even if not in OpenAPI PATCH example
    enabled: uiLabel.enabled,

    height_threshold: uiLabel.heightThreshold,

    label: uiLabel.name,
    width_threshold: uiLabel.widthThreshold,
    // Include categorize field if present (from either vehicleCategory or categorize)
    ...(categorize && { categorize }),
    ...(uiLabel.categorize && !categorize && { categorize: uiLabel.categorize }),
  };
}

export function toUILabel(apiLabel: APIModelLabel, index?: number): UIModelLabel {
  // Map API's categorize field to vehicleCategory
  let vehicleCategory: string | undefined;
  if (apiLabel.categorize === 'special_vehicle') {
    vehicleCategory = 'special';
  } else if (apiLabel.categorize === 'construction_vehicle') {
    vehicleCategory = 'construction';
  }

  return {
    areaThreshold: apiLabel.area_threshold ?? 0, // Default to 0 if not specified
    color: apiLabel.color,
    confidence: apiLabel.confidence,
    enabled: apiLabel.enabled ?? false,
    heightThreshold: apiLabel.height_threshold,
    id: `label_${index ?? Date.now()}`,
    name: apiLabel.label,
    widthThreshold: apiLabel.width_threshold,
    // Include categorize field if present
    ...(apiLabel.categorize && { categorize: apiLabel.categorize }),
    // Include vehicleCategory if mapped
    ...(vehicleCategory && { vehicleCategory }),
  };
}

// Convert array of labels
export function toAPILabels(uiLabels: UIModelLabel[]): APIModelLabel[] {
  return uiLabels.map(toAPILabel);
}

export function toUILabels(apiLabels: APIModelLabel[]): UIModelLabel[] {
  return apiLabels.map((label, index) => toUILabel(label, index));
}
