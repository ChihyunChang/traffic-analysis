
import type { Model } from "../validator/model";
import { modelSchema, modelsListSchema } from "../validator/model";
// import { clients } from "./index";

interface CreateModelRequest {
  name: string;
  type: string;
  size: number;
  description: string;
  parameters?: Record<string, string>;
}

interface UpdateModelRequest {
  name?: string;
  description?: string;
  parameters?: Record<string, string>;
}

export const modelService = {
  async createModel(data: CreateModelRequest): Promise<Model> {
    // In production, this would call the actual API
    // const { data: responseData } = await clients.v1.private.post('/models', data, config);
    // return modelSchema.parse(responseData);

    // Mock implementation for development
    await new Promise((resolve) => setTimeout(resolve, 1000));

    const newModel = {
      createdAt: new Date().toISOString(),
      description: data.description,
      format: "onnx",
      id: `model_${Date.now()}`,
      name: data.name,
      parameters: {
        classes: (data.parameters?.classes || "6"),
        framework: (data.parameters?.framework || "PyTorch"),
        input_size: (data.parameters?.input_size || "640x640"),
        precision: (data.parameters?.precision || "FP16"),
      },
      size: data.size,
      status: "active" as const,
      task: "trafficStatistics",
      type: data.type,
      uploadedAt: new Date().toISOString(),
      version: "1.0.0",
    };

    MOCK_MODELS.push(newModel);
    return modelSchema.parse(newModel);
  },

  async deleteModel(id: string) {
    // In production, this would call the actual API
    // await clients.v1.private.delete(`/models/${id}`, config);

    // Mock implementation for development
    const index = MOCK_MODELS.findIndex((model) => model.id === id);
    if (index !== -1) {
      MOCK_MODELS.splice(index, 1);
    }
  },

  async getModel(id: string) {
    // In production, this would call the actual API
    // const { data } = await clients.v1.private.get(`/models/${id}`, config);
    // return modelSchema.parse(data);

    // Mock implementation for development
    const model = MOCK_MODELS.find((model) => model.id === id);
    if (!model) throw new Error("Model not found");
    return modelSchema.parse(model);
  },

  async getModels() {
    // In production, this would call the actual API
    // const { data } = await clients.v1.private.get('/models', config);
    // return modelsListSchema.parse(data);

    // Mock implementation for development
    return getMockModels();
  },

  async updateModel(id: string, data: UpdateModelRequest): Promise<Model> {
    // In production, this would call the actual API
    // const { data: responseData } = await clients.v1.private.put(`/models/${id}`, data, config);
    // return modelSchema.parse(responseData);

    // Mock implementation for development
    await new Promise((resolve) => setTimeout(resolve, 1000));

    const modelIndex = MOCK_MODELS.findIndex((model) => model.id === id);
    if (modelIndex === -1) {
      throw new Error("Model not found");
    }

    const updatedModel = {
      ...MOCK_MODELS[modelIndex],
      ...data,
    };

    MOCK_MODELS[modelIndex] = updatedModel;
    return modelSchema.parse(updatedModel);
  },

  async uploadModel(
    file: File,
  ) {
    // In production, this would call the actual API
    // const formData = new FormData();
    // formData.append('file', file);
    // const { data } = await clients.v1.private.post('/models/upload', formData, {
    //   headers: { 'Content-Type': 'multipart/form-data' },
    //   onUploadProgress,
    // });
    // return modelSchema.parse(data);

    // Mock implementation for development
    // Simulate API delay
    await new Promise((resolve) => setTimeout(resolve, 2000));

    const newModel = {
      createdAt: new Date().toISOString(),
      description: "Uploaded model",
      format: file.name.split(".").pop() || "onnx",
      id: `model_${Date.now()}`,
      name: file.name.split(".")[0],
      parameters: {
        classes: "6",
        framework: "PyTorch",
        input_size: "640x640",
        precision: "FP16",
      },
      size: file.size,
      status: "active" as const,
      task: "trafficStatistics",
      type: "object_detection",
      uploadedAt: new Date().toISOString(),
      version: "1.0.0",
    };

    MOCK_MODELS.push(newModel);
    return modelSchema.parse(newModel);
  },
};

// Mock data for development
export const MOCK_MODELS = [
  {
    createdAt: "2025-01-15T10:30:00Z",
    description: "Advanced YOLO v8 model optimized for real-time traffic object detection. Supports detection of cars, trucks, buses, motorcycles, bicycles, and pedestrians with high accuracy.",
    format: "onnx",
    id: "model_1",
    name: "Traffic Detection YOLOv8",
    parameters: {
      classes: "6",
      framework: "PyTorch",
      input_size: "640x640",
      precision: "FP16",
    },
    size: 15840000,
    status: "active" as const,
    task: "trafficStatistics",
    type: "object_detection",
    uploadedAt: "2025-01-15T10:35:00Z",
    version: "2.1.0",
  },
  {
    createdAt: "2025-02-10T14:20:00Z",
    description: "Specialized model for railway and train detection. Detects locomotives, passenger cars, freight cars, railway tracks, and signals with optimized performance for railway environments.",
    format: "pt",
    id: "model_2",
    name: "Railway Detection Model v1.5",
    parameters: {
      classes: "5",
      framework: "PyTorch",
      input_size: "800x800",
      precision: "FP32",
    },
    size: 25360000,
    status: "available" as const,
    task: "trainDetection",
    type: "object_detection",
    uploadedAt: "2025-02-10T14:25:00Z",
    version: "1.5.0",
  },
  {
    createdAt: "2025-05-18T09:15:00Z",
    description: "Lightweight TensorFlow Lite model optimized for edge devices. Designed for efficient traffic counting with minimal computational requirements.",
    format: "tflite",
    id: "model_3",
    name: "Traffic Counter Lite",
    parameters: {
      classes: "4",
      framework: "TensorFlow",
      input_size: "416x416",
      precision: "INT8",
    },
    size: 8750000,
    status: "pending" as const,
    task: "trafficStatistics",
    type: "object_detection",
    uploadedAt: "2025-05-18T09:20:00Z",
    version: "1.0.0",
  },
  {
    createdAt: "2025-03-20T11:45:00Z",
    description: "High-performance YOLO v9 model with enhanced accuracy for multi-class vehicle detection and classification in urban traffic scenarios.",
    format: "onnx",
    id: "model_4",
    name: "Urban Traffic YOLOv9",
    parameters: {
      classes: "8",
      framework: "PyTorch",
      input_size: "704x704",
      precision: "FP16",
    },
    size: 28640000,
    status: "active" as const,
    task: "trafficStatistics",
    type: "object_detection",
    uploadedAt: "2025-03-20T11:50:00Z",
    version: "3.0.0",
  },
  {
    createdAt: "2025-04-12T16:20:00Z",
    description: "Real-time pedestrian detection model optimized for crosswalk monitoring and safety applications.",
    format: "onnx",
    id: "model_5",
    name: "Pedestrian Safety Monitor",
    parameters: {
      classes: "3",
      framework: "PyTorch",
      input_size: "512x512",
      precision: "FP32",
    },
    size: 12480000,
    status: "active" as const,
    task: "trafficStatistics",
    type: "object_detection",
    uploadedAt: "2025-04-12T16:25:00Z",
    version: "1.2.0",
  },
  {
    createdAt: "2025-01-08T08:15:00Z",
    description: "Legacy YOLO v5 model for backward compatibility with existing traffic monitoring systems.",
    format: "pt",
    id: "model_6",
    name: "Legacy Traffic YOLOv5",
    parameters: {
      classes: "5",
      framework: "PyTorch",
      input_size: "416x416",
      precision: "FP32",
    },
    size: 14200000,
    status: "available" as const,
    task: "trafficStatistics",
    type: "object_detection",
    uploadedAt: "2025-01-08T08:20:00Z",
    version: "1.0.0",
  },
  {
    createdAt: "2025-02-28T13:30:00Z",
    description: "Specialized freight train detection model for cargo monitoring and logistics applications.",
    format: "onnx",
    id: "model_7",
    name: "Freight Train Detector",
    parameters: {
      classes: "4",
      framework: "PyTorch",
      input_size: "640x640",
      precision: "FP16",
    },
    size: 18920000,
    status: "active" as const,
    task: "trainDetection",
    type: "object_detection",
    uploadedAt: "2025-02-28T13:35:00Z",
    version: "2.0.0",
  },
  {
    createdAt: "2025-05-05T14:10:00Z",
    description: "Experimental model for detecting emergency vehicles with sirens and flashing lights detection capabilities.",
    format: "tflite",
    id: "model_8",
    name: "Emergency Vehicle Detector",
    parameters: {
      classes: "3",
      framework: "TensorFlow",
      input_size: "320x320",
      precision: "INT8",
    },
    size: 6840000,
    status: "pending" as const,
    task: "trafficStatistics",
    type: "object_detection",
    uploadedAt: "2025-05-05T14:15:00Z",
    version: "0.9.0",
  },
  {
    createdAt: "2025-03-15T10:20:00Z",
    description: "Multi-modal transportation detection model supporting cars, bikes, scooters, and public transit vehicles.",
    format: "onnx",
    id: "model_9",
    name: "Multi-Modal Transport Detector",
    parameters: {
      classes: "10",
      framework: "PyTorch",
      input_size: "800x800",
      precision: "FP16",
    },
    size: 32150000,
    status: "active" as const,
    task: "trafficStatistics",
    type: "object_detection",
    uploadedAt: "2025-03-15T10:25:00Z",
    version: "1.5.0",
  },
  {
    createdAt: "2025-04-20T09:45:00Z",
    description: "High-speed rail detection model for bullet trains and metro systems with track anomaly detection.",
    format: "pt",
    id: "model_10",
    name: "High-Speed Rail Monitor",
    parameters: {
      classes: "6",
      framework: "PyTorch",
      input_size: "1024x1024",
      precision: "FP32",
    },
    size: 45280000,
    status: "available" as const,
    task: "trainDetection",
    type: "object_detection",
    uploadedAt: "2025-04-20T09:50:00Z",
    version: "1.8.0",
  },
  {
    createdAt: "2025-01-25T15:30:00Z",
    description: "Compact edge-optimized model for real-time vehicle counting on resource-constrained devices.",
    format: "tflite",
    id: "model_11",
    name: "Edge Vehicle Counter",
    parameters: {
      classes: "3",
      framework: "TensorFlow",
      input_size: "224x224",
      precision: "INT8",
    },
    size: 4120000,
    status: "active" as const,
    task: "trafficStatistics",
    type: "object_detection",
    uploadedAt: "2025-01-25T15:35:00Z",
    version: "1.1.0",
  },
  {
    createdAt: "2025-06-01T12:15:00Z",
    description: "State-of-the-art transformer-based model for complex traffic scenario analysis and behavior prediction.",
    format: "onnx",
    id: "model_12",
    name: "Traffic Behavior Analyzer",
    parameters: {
      classes: "12",
      framework: "Transformers",
      input_size: "896x896",
      precision: "FP16",
    },
    size: 67540000,
    status: "processing" as const,
    task: "trafficStatistics",
    type: "transformer",
    uploadedAt: "2025-06-01T12:20:00Z",
    version: "2.5.0",
  },
  {
    createdAt: "2025-05-22T11:00:00Z",
    description: "Automated railway safety inspection model for detecting track defects, signal malfunctions, and infrastructure issues.",
    format: "pt",
    id: "model_13",
    name: "Railway Safety Inspector",
    parameters: {
      classes: "8",
      framework: "PyTorch",
      input_size: "768x768",
      precision: "FP32",
    },
    size: 38640000,
    status: "active" as const,
    task: "trainDetection",
    type: "object_detection",
    uploadedAt: "2025-05-22T11:05:00Z",
    version: "2.2.0",
  },
  {
    createdAt: "2025-04-30T16:40:00Z",
    description: "Weather-adaptive traffic detection model that maintains accuracy in rain, snow, fog, and low-light conditions.",
    format: "onnx",
    id: "model_14",
    name: "All-Weather Traffic Detector",
    parameters: {
      classes: "7",
      framework: "PyTorch",
      input_size: "672x672",
      precision: "FP16",
    },
    size: 22890000,
    status: "available" as const,
    task: "trafficStatistics",
    type: "object_detection",
    uploadedAt: "2025-04-30T16:45:00Z",
    version: "1.7.0",
  },
  {
    createdAt: "2025-02-14T14:55:00Z",
    description: "Specialized model for detecting and classifying construction vehicles and equipment in work zones.",
    format: "tflite",
    id: "model_15",
    name: "Construction Zone Monitor",
    parameters: {
      classes: "5",
      framework: "TensorFlow",
      input_size: "480x480",
      precision: "FP16",
    },
    size: 11750000,
    status: "failed" as const,
    task: "trafficStatistics",
    type: "object_detection",
    uploadedAt: "2025-02-14T15:00:00Z",
    version: "0.8.0",
  },
];

function getMockModels() {
  return modelsListSchema.parse(MOCK_MODELS);
}
