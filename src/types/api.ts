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
  kind: 'train' | 'intersection';
  sub_type?: 'cross' | 't' | 'general' | null;
  description?: string | null;
  modelops_id: number;
  labels: RecipeLabel[];
  frame: string;
  roi?: number[] | null;
  polygons?: RecipePolygons | null;
  created_user_id: string;
  created_time: string;
  updated_time: string;
  created_user: User;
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

// License types
export interface License {
  id: number;
  name: string;
  description: string;
  stored_filename: string;
  is_default: boolean;
  created_time: string;
  updated_time: string;
  created_user: User;
}

// Extended License type for UI (includes fields not from API)
export interface UILicense extends License {
  status?: 'active' | 'expired' | 'invalid';
  file_name?: string;
  file_size?: number;
  uploaded_at?: string;
  uploaded_by?: string;
  expires_at?: string | null;
}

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
  status?: 'pending' | 'running' | 'completed' | 'failed';
  created_time: string;
  updated_time: string;
  created_user: User;
}

export interface CreateTaskRequest {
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
}

export interface TasksResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: Task[];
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