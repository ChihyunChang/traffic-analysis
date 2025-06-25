// Road types
export type RoadType = 'straight' | 'tJunction' | 'crossroads';

export interface RegionPoint {
  x: number;
  y: number;
}

export interface Region {
  id: string;
  name: string;
  points: RegionPoint[];
  roadType?: RoadType;
  color?: string;
}

export interface RegionConnection {
  id: string;
  sourceId: string;
  destinationId: string;
}

// Recipe status
export type RecipeStatus = 'active' | 'inactive' | 'error';

// Task types - API format (snake_case)
export type TaskType =
  | 'traffic_statistics_straight_road'
  | 'traffic_statistics_intersection'
  | 'traffic_statistics_t_junction'
  | 'train_detection_tra'
  | 'train_detection_thsr'
  | 'train_detection_metro';

// Recipe interface
export interface Recipe {
  id: string;
  name: string;
  description?: string;
  taskType: TaskType;
  status: RecipeStatus;
  createdAt: string;
  updatedAt?: string;

  // Creator info
  createdBy?: {
    id: string;
    username: string;
  };

  // Usage count fields
  activeUsedTasksCount: number;
  totalUsedTasksCount: number;

  // Video info
  videoId?: string;
  videoName?: string;
  extractedFrame?: string;
  extractedFrameTime?: number;

  // Regions and connections
  regions: Region[];
  connections?: RegionConnection[];

  // Points for train detection region
  points?: Array<{ x: number; y: number }>;

  // Train direction configuration for train detection tasks
  // Supports multiple tracks with different directions
  trainDirections?: {
    upperbound: 'upward' | 'downward';
    lowerbound: 'upward' | 'downward';
  };

  // Detection point for counting (center, bottom, top, left, or right of bounding box)
  detectionPoint?: 'center' | 'bottom_center' | 'any_corner_point';

  // Frame processing frequency (every N seconds)
  frameFrequency?: number;

  // Model configuration
  modelId: string;
  modelName?: string;
  modelConfig?: {
    id: string;
    name: string;
    type?: string;
    version?: string;
    size?: string;
    labels: Array<{
      id: string;
      name: string;
      color: string;
      confidence?: number;
      widthThreshold?: number;
      heightThreshold?: number;
      areaThreshold?: number;
      enabled?: boolean;
      categorize?: 'special_vehicle' | 'construction_vehicle';
      vehicleCategory?: string;
    }>;
  };

  // Detection settings
  confidenceThreshold: number;
  classFilter?: string[];
  inferenceStep?: number;
  enableTracking?: boolean;

  // Road type for intersection
  roadType?: RoadType;

  // Sample frame for visualization
  sampleFrame?: string;
  frameImageUrl?: string;
  frameWidth?: number;
  frameHeight?: number;

  // Parameters for advanced settings
  params?: {
    frame_step?: number;
    determination_method?: string;
  };
}

export interface RecipeFormValues {
  // Basic info
  name: string;
  description: string;

  // Task type
  taskType: TaskType | '';
  sceneType?: string;

  // Video
  videoId?: string;
  videoFile?: File | null;
  videoUrl?: string;
  videoName?: string;
  useSampleVideo?: boolean;
  extractedFrame?: string | null;
  extractedFrameTime?: number | null;

  // Regions
  regions: Region[];
  connections?: RegionConnection[];

  // Model config
  modelId: string;
  modelName?: string;
  confidenceThreshold: number;
  classFilter?: string[];
  inferenceStep?: number;
}

export interface FrameObject {
  id: string;
  type: string; // Allow any type of object (vehicle, person, train, etc.)
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface FrameData {
  imageDataUrl: string;
  frameTime: number;
  objects: FrameObject[];
}
