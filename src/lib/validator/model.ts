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

// API Label schema (snake_case) - matches API structure
export const apiLabelSchema = z.object({
  label: z.string(),
  color: z.string(),
  confidence: z.number().min(0).max(1),
  width_threshold: z.number(),
  height_threshold: z.number(),
  area_threshold: z.number(),
  enabled: z.boolean().optional(),
});

// UI Label schema (camelCase) - for UI components
export const uiLabelSchema = z.object({
  id: z.string().optional(),
  name: z.string(),
  color: z.string(),
  confidence: z.number().min(0).max(1),
  widthThreshold: z.number(),
  heightThreshold: z.number(),
  areaThreshold: z.number(),
  enabled: z.boolean().optional(),
});

// For backward compatibility during migration
export const labelSchema = apiLabelSchema.extend({
  // UI compatibility fields
  id: z.string().optional(),
  name: z.string().optional(),
  // Legacy camelCase fields for backward compatibility
  widthThreshold: z.number().optional(),
  heightThreshold: z.number().optional(),
  areaThreshold: z.number().optional(),
});

// Model schema based on API
export const modelSchema = z.object({
  // Additional fields for UI compatibility
  created_time: z.string().optional(),

  description: z.string().optional(),

  file_name: z.string(),

  labels: z.array(labelSchema),

  model_id: z.number(),
  model_name: z.string().min(1, 'Model name is required'),
  size: z.number().optional(),
  status: z.enum(['active', 'available', 'pending', 'failed', 'processing', 'error']).optional(),
  task: z.string().optional(),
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
    size: z.number().positive('Size must be positive'),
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

// Request/Response types for API
export interface CreateModelRequest {
  model_file: File;
  model_id: number;
  model_name: string;
  file_name: string;
  labels: string; // JSON string of labels array
}

export interface UpdateModelRequest {
  labels: ModelLabel[];
}

// UI Model Config (for compatibility with existing components)
export interface ModelConfig {
  id?: number | string;
  name: string;
  description?: string;
  created_time?: string;
  updated_time?: string;
  task: string;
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
}

export interface ModelParseResult {
  success: boolean;
  config?: ModelConfig;
  error?: string;
  labelFile?: string[];
}

// Conversion functions between UI and API formats
export function toAPILabel(uiLabel: UIModelLabel): APIModelLabel {
  return {
    label: uiLabel.name,
    color: uiLabel.color,
    confidence: uiLabel.confidence,
    width_threshold: uiLabel.widthThreshold,
    height_threshold: uiLabel.heightThreshold,
    area_threshold: uiLabel.areaThreshold,
    enabled: uiLabel.enabled,
  };
}

export function toUILabel(apiLabel: APIModelLabel, index?: number): UIModelLabel {
  return {
    id: `label_${index ?? Date.now()}`,
    name: apiLabel.label,
    color: apiLabel.color,
    confidence: apiLabel.confidence,
    widthThreshold: apiLabel.width_threshold,
    heightThreshold: apiLabel.height_threshold,
    areaThreshold: apiLabel.area_threshold,
    enabled: apiLabel.enabled,
  };
}

// Convert array of labels
export function toAPILabels(uiLabels: UIModelLabel[]): APIModelLabel[] {
  return uiLabels.map(toAPILabel);
}

export function toUILabels(apiLabels: APIModelLabel[]): UIModelLabel[] {
  return apiLabels.map((label, index) => toUILabel(label, index));
}
