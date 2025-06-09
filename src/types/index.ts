// Common types
export interface ApiErrorData {
  message?: string;
  code?: string;
  details?: Record<string, unknown>;
}

export interface ProgressEvent {
  loaded: number;
  total: number;
  percent: number;
}

export interface FormSubmitValues<T = Record<string, unknown>> {
  [key: string]: T[keyof T];
}

// Re-export all types
export * from './recipe';
export * from './task';
export type { CreateTaskRequest } from './task-creation';
// Model types are now in validator/model.ts
export type {
  APIModelLabel,
  CreateModelRequest,
  Model,
  ModelConfig,
  ModelLabel,
  ModelParseResult,
  UIModelLabel,
  UpdateModelRequest,
} from '@/lib/validator/model';
export { toAPILabel, toAPILabels, toUILabel, toUILabels } from '@/lib/validator/model';
