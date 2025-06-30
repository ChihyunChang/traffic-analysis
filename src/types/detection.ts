// Base types shared across detection types
export interface BasePrediction {
  name: string;
  rectangle: [number, number, number, number]; // [x1, y1, x2, y2]
  confidence: number;
  track_id: number;
  points?: number[][]; // Legacy field
  color: string;
  // Tracking points (can be any of these)
  bottom_center?: number[][];
  center?: number[][];
  any_corner_point?: number[][];
}

export interface BaseDetectionData {
  video_path: string;
  frame_index: number;
  timing: {
    total_time_ms: number;
    frame_time: string;
  };
  predictions: BasePrediction[];
  kind: string;
  labels?: Array<{
    name: string;
    color: string;
  }>;
}

// Train Detection specific types
export interface TrainPassageResult {
  video_path: string;
  start_frame: number;
  end_frame: number;
  start_time: string;
  end_time: string;
  direction: string; // "up" or "down"
}

export interface TrainDetectionData extends BaseDetectionData {
  image: {
    width: number;
    height: number;
  };
  results: TrainPassageResult[];
  kind: string; // Allow any train_detection_* variant
  region_and_direction: {
    region: {
      points: number[][];
      color: string;
    };
    direction: {
      right: string;
      left: string;
    };
  };
}

// Traffic Flow specific types - DYNAMIC VEHICLE TYPES
export interface TrafficRegion {
  id: string;
  name: string;
  polygon?: number[][]; // WebSocket might use 'polygon'
  points?: number[][]; // Or 'points' field
  color: string;
}

export interface TrafficRoute {
  from: string;
  to: string;
}

// Dynamic counts - can have any vehicle type
export type TrafficCounts = Record<string, number>;

export interface TrafficResult {
  hour: string;
  route: TrafficRoute;
  counts: TrafficCounts; // Dynamic vehicle types
}

export interface TrafficStatisticData extends BaseDetectionData {
  results: TrafficResult[];
  kind: string; // Allow any traffic_statistics_* variant
  region_and_direction: {
    regions?: TrafficRegion[]; // Multiple regions (array)
    region?: TrafficRegion; // Single region (object)
    routes?: TrafficRoute[];
    direction?: {
      right: string;
      left: string;
    }; // For compatibility with train detection
  };
}

// Union type for all detection data
export type DetectionData = TrainDetectionData | TrafficStatisticData;

// Type guards
export const isTrainDetection = (
  data: DetectionData | null | undefined
): data is TrainDetectionData => {
  return data?.kind?.startsWith('train_detection') ?? false;
};

export const isTrafficStatistic = (
  data: DetectionData | null | undefined
): data is TrafficStatisticData => {
  return data?.kind?.startsWith('traffic_statistics') ?? false;
};

// WebSocket message format that includes detection data
export interface DetectionWebSocketMessage {
  type: 'detection_data' | 'frame_data' | 'error';
  data?: DetectionData;
  frame?: string; // Base64 encoded image
  error?: string;
  timestamp: string;
}

// Helper to extract detection counts by type
export const getDetectionCounts = (predictions: BasePrediction[]): Record<string, number> => {
  return predictions.reduce(
    (acc, pred) => {
      acc[pred.name] = (acc[pred.name] || 0) + 1;
      return acc;
    },
    {} as Record<string, number>
  );
};

// Helper to format detection stats
export const formatDetectionStats = (data: DetectionData | null): string => {
  if (!data) return 'Waiting for data...';

  const fps = data.timing.total_time_ms > 0 ? (1000 / data.timing.total_time_ms).toFixed(1) : '0';

  if (isTrainDetection(data)) {
    return `Frame: ${data.frame_index} | Processing: ${data.timing.total_time_ms.toFixed(1)}ms | FPS: ${fps} | Trains: ${data.predictions.length}`;
  } else {
    const counts = getDetectionCounts(data.predictions);
    const typeStr = Object.entries(counts)
      .map(([type, count]) => `${type}: ${count}`)
      .join(', ');

    return `Frame: ${data.frame_index} | ${data.timing.total_time_ms.toFixed(1)}ms | FPS: ${fps} | ${typeStr || 'No vehicles'}`;
  }
};
