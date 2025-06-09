import type { ModelConfig, UIModelLabel } from "@/lib/validator/model";

// Mock labels for different task types
const trafficLabels: UIModelLabel[] = [
  {
    name: "car",
    id: "1",
    color: "#FF6B6B",
    confidence: 0.75,
    widthThreshold: 32,
    heightThreshold: 32,
    areaThreshold: 1024,
    enabled: true,
  },
  {
    name: "truck",
    id: "2",
    color: "#4ECDC4",
    confidence: 0.8,
    widthThreshold: 48,
    heightThreshold: 48,
    areaThreshold: 2304,
    enabled: true,
  },
  {
    name: "bus",
    id: "3",
    color: "#45B7D1",
    confidence: 0.7,
    widthThreshold: 64,
    heightThreshold: 64,
    areaThreshold: 4096,
    enabled: true,
  },
  {
    name: "motorcycle",
    id: "4",
    color: "#FFA07A",
    confidence: 0.65,
    widthThreshold: 24,
    heightThreshold: 24,
    areaThreshold: 576,
    enabled: true,
  },
  {
    name: "bicycle",
    id: "5",
    color: "#98D8C8",
    confidence: 0.6,
    widthThreshold: 20,
    heightThreshold: 20,
    areaThreshold: 400,
    enabled: true,
  },
  {
    name: "person",
    id: "6",
    color: "#DDA0DD",
    confidence: 0.7,
    widthThreshold: 16,
    heightThreshold: 32,
    areaThreshold: 512,
    enabled: true,
  },
  {
    name: "traffic_light",
    id: "7",
    color: "#F7DC6F",
    confidence: 0.85,
    widthThreshold: 12,
    heightThreshold: 24,
    areaThreshold: 288,
    enabled: false,
  },
  {
    name: "stop_sign",
    id: "8",
    color: "#BB8FCE",
    confidence: 0.9,
    widthThreshold: 20,
    heightThreshold: 20,
    areaThreshold: 400,
    enabled: false,
  },
];

const trainLabels: UIModelLabel[] = [
  {
    name: "locomotive",
    id: "1",
    color: "#FF6B6B",
    confidence: 0.85,
    widthThreshold: 100,
    heightThreshold: 80,
    areaThreshold: 8000,
    enabled: true,
  },
  {
    name: "passenger_car",
    id: "2",
    color: "#4ECDC4",
    confidence: 0.8,
    widthThreshold: 80,
    heightThreshold: 60,
    areaThreshold: 4800,
    enabled: true,
  },
  {
    name: "freight_car",
    id: "3",
    color: "#45B7D1",
    confidence: 0.8,
    widthThreshold: 80,
    heightThreshold: 60,
    areaThreshold: 4800,
    enabled: true,
  },
  {
    name: "track",
    id: "4",
    color: "#FFA07A",
    confidence: 0.75,
    widthThreshold: 40,
    heightThreshold: 20,
    areaThreshold: 800,
    enabled: true,
  },
  {
    name: "signal",
    id: "5",
    color: "#98D8C8",
    confidence: 0.9,
    widthThreshold: 15,
    heightThreshold: 30,
    areaThreshold: 450,
    enabled: true,
  },
];

const vehicleLabels: UIModelLabel[] = [
  {
    name: "vehicle",
    id: "1",
    color: "#FF6B6B",
    confidence: 0.75,
    widthThreshold: 32,
    heightThreshold: 32,
    areaThreshold: 1024,
    enabled: true,
  },
];

const railTransitLabels: UIModelLabel[] = [
  {
    name: "train",
    id: "1",
    color: "#FF6B6B",
    confidence: 0.85,
    widthThreshold: 100,
    heightThreshold: 80,
    areaThreshold: 8000,
    enabled: true,
  },
  {
    name: "subway",
    id: "2",
    color: "#4ECDC4",
    confidence: 0.8,
    widthThreshold: 90,
    heightThreshold: 70,
    areaThreshold: 6000,
    enabled: true,
  },
  {
    name: "high_speed_rail",
    id: "3",
    color: "#45B7D1",
    confidence: 0.9,
    widthThreshold: 120,
    heightThreshold: 90,
    areaThreshold: 10000,
    enabled: true,
  },
];

// Mock model configurations for different scenarios
export const mockModelConfigs = {
  
  
// Legacy configurations (for backward compatibility)
default: {
    description: "General purpose object detection model",
    id: 9,
    labels: trafficLabels.slice(0, 5),
    name: "Object Detection Model",
    task: "object_detection",
    version: "1.0.0",
  },
  


// Train Detection Models (4 types with train, subway, high-speed rail labels)
railTransit1: {
    description: "Basic rail transit detection for urban transport",
    id: 5,
    labels: railTransitLabels,
    name: "Urban Rail Detector v1.0",
    task: "trainDetection",
    version: "1.0.0",
  },
  


railTransit2: {
    description: "Advanced rail transit with multi-class support",
    id: 6,
    labels: railTransitLabels,
    name: "Multi-Rail Detector v2.0",
    task: "trainDetection",
    version: "2.0.0",
  },
  


railTransit3: {
    description: "High-precision rail detection for safety monitoring",
    id: 7,
    labels: railTransitLabels,
    name: "Rail Safety Monitor v1.5",
    task: "trainDetection",
    version: "1.5.0",
  },
  
  
  

railTransit4: {
    description: "Real-time rail transit tracking system",
    id: 8,
    labels: railTransitLabels,
    name: "Rail Transit Tracker v3.0",
    task: "trainDetection",
    version: "3.0.0",
  },
  

railTransitDetection: {
    description: "Advanced rail transit detection model for train, subway, and high-speed rail monitoring",
    id: 13,
    labels: railTransitLabels,
    name: "Rail Transit Detection Model v3.0",
    task: "trainDetection",
    version: "3.0.0",
  },
  

trafficDetection: {
    description: "Advanced traffic object detection model with support for multiple vehicle types and pedestrians",
    id: 10,
    labels: trafficLabels,
    name: "Traffic Detection Model v2.1",
    task: "trafficStatistics",
    version: "2.1.0",
  },
  
// Traffic Statistics Models (4 types with vehicle label)
trafficVehicle1: {
    description: "Basic vehicle detection model for traffic monitoring",
    id: 1,
    labels: vehicleLabels,
    name: "Traffic Vehicle Detector v1.0",
    task: "trafficStatistics",
    version: "1.0.0",
  },
  
  
  trafficVehicle2: {
    description: "Enhanced vehicle detection with improved accuracy",
    id: 2,
    labels: vehicleLabels,
    name: "Traffic Vehicle Detector v2.0",
    task: "trafficStatistics",
    version: "2.0.0",
  },
  trafficVehicle3: {
    description: "High-speed vehicle detection for highway monitoring",
    id: 3,
    labels: vehicleLabels,
    name: "Highway Vehicle Detector v1.5",
    task: "trafficStatistics",
    version: "1.5.0",
  },
  trafficVehicle4: {
    description: "All-weather vehicle detection with night vision",
    id: 4,
    labels: vehicleLabels,
    name: "All-Weather Vehicle Detector v3.0",
    task: "trafficStatistics",
    version: "3.0.0",
  },
  trainDetection: {
    description: "Specialized model for detecting trains and railway infrastructure",
    id: 11,
    labels: trainLabels,
    name: "Railway Detection Model v1.0",
    task: "trainDetection",
    version: "1.0.0",
  },
  vehicleDetection: {
    description: "Simple vehicle detection model for general traffic monitoring",
    id: 12,
    labels: vehicleLabels,
    name: "Vehicle Detection Model v1.5",
    task: "trafficStatistics",
    version: "1.5.0",
  },
};

/**
 * Get mock model configuration based on model name or task type
 */
export function getMockModelConfig(
  model?: { name?: string; description?: string; type?: string; id?: string },
  taskType?: string
): ModelConfig {
  // Try to determine the type of model from its name, id or type
  const modelName = model?.name?.toLowerCase() || "";
  const modelId = model?.id || "";
  const task = taskType?.toLowerCase() || "";

  // PRIORITY 1: Check task type first (most reliable)
  if (task === "traindetection" || task === "trainDetection") {
    // Check for specific train model IDs
    if (modelId === "model_train_1" || modelId === "model_5") {
      const config = { ...mockModelConfigs.railTransit1, ...model };
      return { ...config, id: modelId }; // Preserve original model ID
    }
    if (modelId === "model_train_2" || modelId === "model_6") {
      const config = { ...mockModelConfigs.railTransit2, ...model };
      return { ...config, id: modelId };
    }
    if (modelId === "model_train_3" || modelId === "model_7") {
      const config = { ...mockModelConfigs.railTransit3, ...model };
      return { ...config, id: modelId };
    }
    if (modelId === "model_train_4" || modelId === "model_8") {
      const config = { ...mockModelConfigs.railTransit4, ...model };
      return { ...config, id: modelId };
    }
    
    // Check for legacy train model IDs
    if (modelId === "model_2" || modelId === "model_7" || modelId === "model_10" || modelId === "model_13") {
      const config = { ...mockModelConfigs.trainDetection, ...model };
      return { ...config, id: modelId }; // Preserve original model ID
    }
    
    // Default for any trainDetection task
    return {
      ...mockModelConfigs.railTransit1,
      description: model?.description || mockModelConfigs.railTransit1.description,
      id: model?.id || "model_train_default",
      name: model?.name || mockModelConfigs.railTransit1.name, // Use model's ID or a default
    };
  }
  
  if (task === "trafficstatistics" || task === "trafficStatistics") {
    // Check for specific traffic model IDs
    if (modelId === "model_traffic_1" || modelId === "model_1") {
      const config = { ...mockModelConfigs.trafficVehicle1, ...model };
      return { ...config, id: modelId }; // Preserve original model ID
    }
    if (modelId === "model_traffic_2" || modelId === "model_2") {
      const config = { ...mockModelConfigs.trafficVehicle2, ...model };
      return { ...config, id: modelId };
    }
    if (modelId === "model_traffic_3" || modelId === "model_3") {
      const config = { ...mockModelConfigs.trafficVehicle3, ...model };
      return { ...config, id: modelId };
    }
    if (modelId === "model_traffic_4" || modelId === "model_4") {
      const config = { ...mockModelConfigs.trafficVehicle4, ...model };
      return { ...config, id: modelId };
    }
    
    // Check for legacy traffic model IDs
    if (modelId === "model_1" || modelId === "model_3" || modelId === "model_4" || modelId === "model_5" || 
        modelId === "model_6" || modelId === "model_8" || modelId === "model_9" || modelId === "model_11" || 
        modelId === "model_12" || modelId === "model_14" || modelId === "model_15") {
      const config = { ...mockModelConfigs.trafficDetection, ...model };
      return { ...config, id: modelId }; // Preserve original model ID
    }
    
    // Default for any trafficStatistics task
    return {
      ...mockModelConfigs.trafficVehicle1,
      description: model?.description || mockModelConfigs.trafficVehicle1.description,
      id: model?.id || "model_traffic_default",
      name: model?.name || mockModelConfigs.trafficVehicle1.name, // Use model's ID or a default
    };
  }

  // PRIORITY 2: Check for specific model IDs (in case task type is missing)
  if (modelId) {
    // Traffic Vehicle Models
    if (modelId === "model_traffic_1" || modelId === "model_1") {
      const config = { ...mockModelConfigs.trafficVehicle1, ...model };
      return { ...config, id: modelId }; // Preserve original model ID
    }
    if (modelId === "model_traffic_2" || modelId === "model_2") {
      const config = { ...mockModelConfigs.trafficVehicle2, ...model };
      return { ...config, id: modelId };
    }
    if (modelId === "model_traffic_3" || modelId === "model_3") {
      const config = { ...mockModelConfigs.trafficVehicle3, ...model };
      return { ...config, id: modelId };
    }
    if (modelId === "model_traffic_4" || modelId === "model_4") {
      const config = { ...mockModelConfigs.trafficVehicle4, ...model };
      return { ...config, id: modelId };
    }
    
    // Rail Transit Models
    if (modelId === "model_train_1" || modelId === "model_5") {
      const config = { ...mockModelConfigs.railTransit1, ...model };
      return { ...config, id: modelId }; // Preserve original model ID
    }
    if (modelId === "model_train_2" || modelId === "model_6") {
      const config = { ...mockModelConfigs.railTransit2, ...model };
      return { ...config, id: modelId };
    }
    if (modelId === "model_train_3" || modelId === "model_7") {
      const config = { ...mockModelConfigs.railTransit3, ...model };
      return { ...config, id: modelId };
    }
    if (modelId === "model_train_4" || modelId === "model_8") {
      const config = { ...mockModelConfigs.railTransit4, ...model };
      return { ...config, id: modelId };
    }
    
    // Legacy train models (model_2, model_7, model_10, model_13)
    if (modelId === "model_2" || modelId === "model_7" || modelId === "model_10" || modelId === "model_13") {
      const config = { ...mockModelConfigs.trainDetection, ...model };
      return { ...config, id: modelId }; // Preserve original model ID
    }
  }

  // PRIORITY 3: Check for name patterns (fallback)
  if (
    modelName.includes("rail") ||
    modelName.includes("train") ||
    modelName.includes("subway") ||
    modelName.includes("urban rail") ||
    modelName.includes("multi-rail")
  ) {
    return {
      ...mockModelConfigs.railTransit1,
      description: model?.description || mockModelConfigs.railTransit1.description,
      id: model?.id || "model_train_default",
      name: model?.name || mockModelConfigs.railTransit1.name, // Use model's ID or a default
    };
  }

  if (
    modelName.includes("traffic") ||
    modelName.includes("vehicle") ||
    modelName.includes("highway") ||
    modelName.includes("weather")
  ) {
    return {
      ...mockModelConfigs.trafficVehicle1,
      description: model?.description || mockModelConfigs.trafficVehicle1.description,
      id: model?.id || "model_traffic_default",
      name: model?.name || mockModelConfigs.trafficVehicle1.name, // Use model's ID or a default
    };
  }

  // Legacy fallback for older model names
  if (modelName.includes("railway")) {
    return {
      ...mockModelConfigs.trainDetection,
      description: model?.description || mockModelConfigs.trainDetection.description,
      id: model?.id || "model_train_legacy",
      name: model?.name || mockModelConfigs.trainDetection.name, // Use model's ID or a default
    };
  }

  // Default configuration - should rarely be reached
  return {
    ...mockModelConfigs.default,
    description: model?.description || mockModelConfigs.default.description,
    id: model?.id || "model_default",
    name: model?.name || mockModelConfigs.default.name, // Use model's ID or a default
  };
}

/**
 * Generate random model configuration for testing
 */
export function generateRandomModelConfig(): ModelConfig {
  const configs = Object.values(mockModelConfigs);
  const randomConfig = configs[Math.floor(Math.random() * configs.length)];
  
  // Randomize some values
  const labels = randomConfig.labels.map((label, index) => ({
    ...label,
    confidence: Math.round((0.5 + Math.random() * 0.4) * 100) / 100,
    // 0.5 to 0.9
enabled: Math.random() > 0.2, 
    id: `${Date.now()}-${index}`, // 80% chance of being enabled
  }));

  return {
    ...randomConfig,
    labels,
    name: `${randomConfig.name} (Copy)`,
  };
}