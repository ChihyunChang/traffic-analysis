/**
 * Pagination types for consistent API pagination across the application
 */

// Base pagination parameters for API requests
export interface PaginationParams {
  page?: string;
  page_size?: string;
}

// Search parameters
export interface SearchParams {
  name?: string;
}

// Filter parameters for different entities
export interface RecipeFilterParams {
  recipe_kind?: 'train_detection_tra' | 'train_detection_thsr' | 'train_detection_metro' | 
                'traffic_statistics_straight_road' | 'traffic_statistics_intersection' | 'traffic_statistics_t_junction';
}

export interface ModelFilterParams {
  model_kind?: 'train_detection' | 'traffic_statistics';
}


// Combined parameters for specific entities
export interface RecipePaginationParams extends PaginationParams, SearchParams, RecipeFilterParams {}
export interface ModelPaginationParams extends PaginationParams, SearchParams, ModelFilterParams {}
export interface TaskPaginationParams extends PaginationParams, SearchParams {
  status?: string;
  ordering?: string;
}
export interface LicensePaginationParams extends PaginationParams, SearchParams {
  is_default?: string;
  ordering?: string;
}
export interface UserPaginationParams extends PaginationParams, SearchParams {
  username?: string;
  email?: string;
  group?: string;
  ordering?: string;
}

// Standard paginated response format
export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

// UI pagination state
export interface PaginationState {
  page: number;
  pageSize: number;
  total: number;
  hasNext: boolean;
  hasPrevious: boolean;
}

// UI pagination controls
export interface PaginationControls {
  page: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
}

// Search and filter state
export interface SearchState {
  searchTerm: string;
  debouncedSearchTerm: string;
  onSearchChange: (term: string) => void;
  onSearchClear: () => void;
}

// Generic filter state
export interface FilterState<T = Record<string, unknown>> {
  filters: T;
  onFilterChange: (key: keyof T, value: T[keyof T]) => void;
  onFiltersClear: () => void;
}

// Page size options
export const PAGE_SIZE_OPTIONS = [
  { label: '10', value: '10' },
  { label: '20', value: '20' },
  { label: '50', value: '50' },
  { label: '100', value: '100' },
  { label: 'All', value: 'all' },
] as const;

// Default page sizes
export const DEFAULT_PAGE_SIZE = 10;
export const DEFAULT_PAGE = 1;

// Recipe kind options for filter
export const RECIPE_KIND_OPTIONS = [
  { label: 'Train Detection (TRA)', value: 'train_detection_tra' },
  { label: 'Train Detection (THSR)', value: 'train_detection_thsr' },
  { label: 'Train Detection (Metro)', value: 'train_detection_metro' },
  { label: 'Traffic - Straight Road', value: 'traffic_statistics_straight_road' },
  { label: 'Traffic - Intersection', value: 'traffic_statistics_intersection' },
  { label: 'Traffic - T-Junction', value: 'traffic_statistics_t_junction' },
] as const;

// Model kind options for filter
export const MODEL_KIND_OPTIONS = [
  { label: 'Train Detection', value: 'train_detection' },
  { label: 'Traffic Statistics', value: 'traffic_statistics' },
] as const;

