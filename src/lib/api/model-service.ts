
import type { Model } from "../validator/model";
import { modelSchema, modelsListSchema } from "../validator/model";
// import { clients } from "./index";

interface CreateModelRequest {
  name: string;
  type: string;
  size: number;
  description: string;
  parameters?: Record<string, string>;
  fileName?: string;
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
      fileName: data.fileName,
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
      parameters: data.parameters || MOCK_MODELS[modelIndex].parameters,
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
      fileName: file.name,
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
      type: "trafficStatistics",
      uploadedAt: new Date().toISOString(),
      version: "1.0.0",
    };

    MOCK_MODELS.push(newModel);
    return modelSchema.parse(newModel);
  },
};

// Mock data for development - Simplified models only
export const MOCK_MODELS = [
  // Traffic Statistics Models with vehicle detection
  {
    createdAt: "2024-06-10T09:30:00Z",
    description: "Basic vehicle detection model for traffic monitoring",
    fileName: "traffic_vehicle_detector_v1.onnx",
    format: "onnx",
    id: "model_traffic_1",
    name: "Traffic Vehicle Detector v1.0",
    parameters: {
      classes: "1",
      framework: "PyTorch",
      input_size: "640x640",
      precision: "FP16",
    },
    size: 8500000,
    status: "active" as const,
    task: "trafficStatistics",
    type: "trafficStatistics",
    uploadedAt: "2024-06-10T09:35:00Z",
    version: "1.0.0",
  },
  {
    createdAt: "2024-06-11T10:00:00Z",
    description: "Enhanced vehicle detection with improved accuracy",
    fileName: "traffic_vehicle_detector_v2.onnx",
    format: "onnx",
    id: "model_traffic_2",
    name: "Traffic Vehicle Detector v2.0",
    parameters: {
      classes: "1",
      framework: "PyTorch",
      input_size: "800x800",
      precision: "FP16",
    },
    size: 12000000,
    status: "active" as const,
    task: "trafficStatistics",
    type: "trafficStatistics",
    uploadedAt: "2024-06-11T10:05:00Z",
    version: "2.0.0",
  },
  {
    createdAt: "2024-06-12T11:30:00Z",
    description: "High-speed vehicle detection for highway monitoring",
    fileName: "highway_vehicle_detector_v1.5.onnx",
    format: "onnx",
    id: "model_traffic_3",
    name: "Highway Vehicle Detector v1.5",
    parameters: {
      classes: "1",
      framework: "PyTorch",
      input_size: "704x704",
      precision: "FP16",
    },
    size: 10500000,
    status: "active" as const,
    task: "trafficStatistics",
    type: "trafficStatistics",
    uploadedAt: "2024-06-12T11:35:00Z",
    version: "1.5.0",
  },
  {
    createdAt: "2024-06-13T12:00:00Z",
    description: "All-weather vehicle detection with night vision",
    fileName: "all_weather_vehicle_detector_v3.pt",
    format: "pt",
    id: "model_traffic_4",
    name: "All-Weather Vehicle Detector v3.0",
    parameters: {
      classes: "1",
      framework: "PyTorch",
      input_size: "896x896",
      precision: "FP32",
    },
    size: 15000000,
    status: "active" as const,
    task: "trafficStatistics",
    type: "trafficStatistics",
    uploadedAt: "2024-06-13T12:05:00Z",
    version: "3.0.0",
  },
  
  // Train Detection Models with rail transit labels
  {
    createdAt: "2024-06-14T13:00:00Z",
    description: "Basic rail transit detection for urban transport",
    fileName: "urban_rail_detector_v1.onnx",
    format: "onnx",
    id: "model_train_1",
    name: "Urban Rail Detector v1.0",
    parameters: {
      classes: "3",
      framework: "PyTorch",
      input_size: "800x800",
      precision: "FP16",
    },
    size: 35000000,
    status: "active" as const,
    task: "trainDetection",
    type: "trainDetection",
    uploadedAt: "2024-06-14T13:05:00Z",
    version: "1.0.0",
  },
  {
    createdAt: "2024-06-15T14:00:00Z",
    description: "Advanced rail transit with multi-class support",
    fileName: "multi_rail_detector_v2.pt",
    format: "pt",
    id: "model_train_2",
    name: "Multi-Rail Detector v2.0",
    parameters: {
      classes: "3",
      framework: "PyTorch",
      input_size: "1024x1024",
      precision: "FP32",
    },
    size: 45000000,
    status: "active" as const,
    task: "trainDetection",
    type: "trainDetection",
    uploadedAt: "2024-06-15T14:05:00Z",
    version: "2.0.0",
  },
  {
    createdAt: "2024-06-16T15:00:00Z",
    description: "High-precision rail detection for safety monitoring",
    fileName: "rail_safety_monitor_v1.5.onnx",
    format: "onnx",
    id: "model_train_3",
    name: "Rail Safety Monitor v1.5",
    parameters: {
      classes: "3",
      framework: "PyTorch",
      input_size: "960x960",
      precision: "FP16",
    },
    size: 40000000,
    status: "active" as const,
    task: "trainDetection",
    type: "trainDetection",
    uploadedAt: "2024-06-16T15:05:00Z",
    version: "1.5.0",
  },
  {
    createdAt: "2024-06-17T16:00:00Z",
    description: "Real-time rail transit tracking system",
    fileName: "rail_transit_tracker_v3.pt",
    format: "pt",
    id: "model_train_4",
    name: "Rail Transit Tracker v3.0",
    parameters: {
      classes: "3",
      framework: "PyTorch",
      input_size: "1280x1280",
      precision: "FP32",
    },
    size: 55000000,
    status: "active" as const,
    task: "trainDetection",
    type: "trainDetection",
    uploadedAt: "2024-06-17T16:05:00Z",
    version: "3.0.0",
  },
];

function getMockModels() {
  return modelsListSchema.parse(MOCK_MODELS);
}
