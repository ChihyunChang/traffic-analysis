// Auto-generated types based on OpenAPI specification

// Auth types
export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  user: User;
}

// User types
export interface User {
  id: string;
  username: string;
  email?: string;
  groups?: string[];
  is_active?: boolean;
  created_time?: string;
  updated_time?: string;
}

export interface CreateUserRequest {
  username: string;
  email: string;
  password: string;
  password2: string;
  groups: string[];
}

export interface UpdateUserRequest {
  is_active?: boolean;
  groups?: string[];
}

export interface UsersResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: User[];
}

// Model types
export interface Model {
  id: number;
  model_id: number;
  model_name: string;
  file_name: string;
  kind?: string;
  labels: ModelLabel[];
  created_time?: string;
  updated_time?: string;
  created_user?: User;
}

export interface ModelLabel {
  label: string;
  color: string;
  confidence: number;
  width_threshold: number;
  height_threshold: number;
  area_threshold?: number;
}

export interface CreateModelRequest {
  kind?: string;
  model_file: File;
  model_id: number;
  model_name: string;
  file_name: string;
  labels: string; // JSON string of ModelLabel[]
}

export interface UpdateModelRequest {
  labels: ModelLabel[];
}

export interface ModelsResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: Model[];
}

// Recipe types
export interface Recipe {
  id: number;
  name: string;
  description?: string | null;
  created_time: string;
  updated_time: string;
  recipe_kind: string;
  model?: {
    license_key: string;
    labels: RecipeLabel[];
    model_id: number;
    model_name: string;
  };
  annotations?: {
    polygons?: RecipePolygon[];
    routes?: RecipeRoute[];
    [key: string]: unknown;
  };
  params?: {
    frame_step?: number;
    determination_method?: string;
  };
  // Legacy fields for backward compatibility
  kind?: 'train' | 'intersection';
  sub_type?: 'cross' | 't' | 'general' | null;
  modelops_id?: number;
  labels?: RecipeLabel[];
  frame?: string;
  roi?: number[] | null;
  polygons?: RecipePolygons | null;
  created_user_id?: string;
  created_user?: User;
}

export interface RecipeLabel {
  label: string;
  color: string;
  confidence: number;
  width_threshold: number;
  height_threshold: number;
  area_threshold: number;
}

export interface RecipePolygon {
  id: string;
  name: string;
  points: Array<{ x: number; y: number }>;
}

export interface RecipeRoute {
  from: string;
  to: string;
}

export interface RecipePolygons {
  polygons: RecipePolygon[];
  routes: RecipeRoute[];
}

export interface CreateRecipeRequest {
  kind: 'train' | 'intersection';
  sub_type?: 'cross' | 't' | 'general';
  modelops_id: number;
  labels: string; // JSON string of RecipeLabel[]
  frame: File;
  roi?: string; // JSON string of number[]
  polygons?: string; // JSON string of RecipePolygons
  description?: string;
}

export interface UpdateRecipeRequest {
  modelops_id?: number;
  labels?: RecipeLabel[];
  roi?: number[];
}

export interface RecipesResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: Recipe[];
}

// Import License types from validator (single source of truth)
import type { License } from '@/lib/validator/license';
export type { License, LicensesList } from '@/lib/validator/license';
export type UILicense = License;

export interface CreateLicenseRequest {
  file: File;
  name: string;
  description?: string;
  is_default?: string; // "true" or "false"
}

export interface UpdateLicenseRequest {
  name?: string;
  description?: string;
  is_default?: boolean;
}

export interface LicensesResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: License[];
}

// Task types
export interface Task {
  id: number;
  name: string;
  description: string;
  kind: 'train' | 'intersection';
  folder: string;
  recipes_id: number;
  licenses_id: number;
  task_directly: boolean;
  status?: string; // More flexible to handle various status formats from API
  start_time?: string | null;
  finished_time?: string | null;
  container_ip?: string | null;
  container_id?: string | null;
  container_port?: string | null;
  message?: string | null;
  volumes?: Record<string, string | number | boolean>;
  created_time: string;
  updated_time: string;
  created_user_id: string;
  created_user: User;
}

export interface CreateTaskRequest {
  name?: string;
  description?: string;
  kind: 'train' | 'intersection';
  folder: string;
  recipes_id: number;
  licenses_id: number;
  task_directly: boolean;
}

export interface UpdateTaskRequest {
  name?: string;
  description?: string;
  recipes_id?: number;
  licenses_id?: number;
  folder?: string;
}

export interface TasksResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: Task[];
}

export interface TaskStatusResponse {
  status: string;
  progress?: string | number; // API can return "70/100" string or number
  message?: string;
  updated_time?: string;
}

// Error response
export interface ErrorResponse {
  error: string;
}

// Pagination params
export interface PaginationParams {
  page?: string;
  page_size?: string;
}

export interface TaskPaginationParams extends PaginationParams {
  name?: string;
  status?: string;
  ordering?: string;
}

export interface UserPaginationParams extends PaginationParams {
  username?: string;
  email?: string;
  group?: string;
  ordering?: string;
}

export interface LicensePaginationParams extends PaginationParams {
  name?: string;
  is_default?: string;
  ordering?: string;
}