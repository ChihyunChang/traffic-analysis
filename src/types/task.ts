// Task Metrics interface
export interface TaskMetrics {
  processingTime?: number;
  objectsDetected?: number;
  frameRate?: number;
  accuracy?: number;
  [key: string]: number | undefined;
}

// Task types
// API statuses: not_started, pending, running, stopped, failed, completed
export type TaskStatus =
  | "not_started"  // Task created but not started yet
  | "pending"      // Task is queued and waiting to run
  | "running"      // Task is actively processing
  | "stopped"      // Task was manually stopped
  | "failed"       // Task encountered an error
  | "completed";   // Task finished successfully

// Task priority
export type TaskPriority = "low" | "medium" | "high";

// Task result types (base task types for tasks)
export type TaskResultType =
  | "traffic_statistics"
  | "train_detection";

// Basic task interface
export interface Task {
  id: string | number;
  name: string;
  description?: string;
  status: TaskStatus;
  priority?: TaskPriority;
  progress?: number; // 0-100
  
  // API fields (new structure)
  folder?: string; // replaces localPath in some cases
  recipes_id?: number;
  start_time?: string;
  finished_time?: string;
  created_time?: string;
  updated_time?: string;
  created_user_id?: string;
  created_user?: {
    id: string;
    username: string;
  };
  container_port?: string; // WebSocket port from container
  
  // Legacy/UI fields (for compatibility)
  createdAt?: string;
  startedAt?: string;
  completedAt?: string;
  startTime?: string; // Alternative naming for startedAt
  endTime?: string; // Alternative naming for completedAt
  duration?: number; // in seconds
  recipeId?: string;
  recipeName?: string;
  resultType?: TaskResultType;
  taskType?: TaskResultType; // Added for compatibility
  videoId?: string;
  videoName?: string;
  videoUrl?: string; // Video URL
  localPath?: string; // Local file path
  resultsCount?: number; // Number of objects detected/counted
  thumbnail?: string;
  error?: string;
  userId?: string;
  userName?: string;
  metrics?: TaskMetrics; // Added for task metrics
  [key: string]: unknown;
}

// Task statistics interface
export interface TaskStats {
  total: number;
  not_started: number;
  pending: number;
  running: number;
  completed: number;
  failed: number;
  stopped: number;
}

// Task filter interface
export interface TaskFilter {
  status?: TaskStatus[];
  priority?: TaskPriority[];
  dateRange?: {
    from: Date;
    to: Date;
  };
  search?: string;
  userId?: string;
}

// Task creation/submission parameters
export interface TaskSubmission {
  name: string;
  description?: string;
  priority: TaskPriority;
  recipeId: string;
  videoId?: string;
}

// Task update parameters
export interface TaskUpdate {
  id: string;
  status?: TaskStatus;
  progress?: number;
  error?: string;
  recipeId?: string;
  taskType?: TaskResultType;
  localPath?: string;
}
