import type {
  APIModelLabel,
  CreateModelRequest,
  Model,
  ModelLabel,
  UIModelLabel,
  UpdateModelRequest,
} from '@/lib/validator/model';

import { USE_MOCK_API } from '../config/mock-config';
import { ErrorService } from '../errors';
import type { Model as UIModel } from '../store/model-store';
import { toAPILabel, toUILabels } from '../validator/model';
import { clients } from './index';

// Helper to convert between legacy format and new format
function convertLegacyLabelToAPI(label: ModelLabel | UIModelLabel): APIModelLabel {
  // Check if it's a UIModelLabel (has 'name' property)
  if ('name' in label) {
    const uiLabel = label as UIModelLabel;
    return toAPILabel(uiLabel);
  }

  // Check if it's already an APIModelLabel (has 'label' property)
  if ('label' in label && 'width_threshold' in label) {
    return label as APIModelLabel;
  }

  // Handle legacy mixed format (ModelLabel type)
  const legacyLabel = label as ModelLabel;
  return {
    area_threshold: legacyLabel.area_threshold || legacyLabel.areaThreshold || 1024,
    color: legacyLabel.color,
    confidence: legacyLabel.confidence || 0.75,
    enabled: legacyLabel.enabled !== false,
    height_threshold: legacyLabel.height_threshold || legacyLabel.heightThreshold || 32,
    label: legacyLabel.label || legacyLabel.name || 'unknown',
    width_threshold: legacyLabel.width_threshold || legacyLabel.widthThreshold || 32,
  };
}

// Helper to convert between legacy and new model formats
function convertModelFromAPI(
  apiModel: Model
): UIModel & { labels?: UIModelLabel[]; task?: string } {
  return {
    createdAt: apiModel.created_time || new Date().toISOString(),
    description: apiModel.description || '',
    fileName: apiModel.file_name,
    id: `model_${apiModel.model_id}`,
    labels: toUILabels(apiModel.labels as APIModelLabel[]),
    name: apiModel.model_name,
    size: apiModel.size || 0,
    status: apiModel.status || 'active',
    task: apiModel.task,
    type: apiModel.task || 'trafficStatistics',
  };
}

// Currently unused but kept for potential future use
// function convertModelToAPI(model: UIModel & { labels?: ModelLabel[]; task?: string }): Model {
//   const modelId =
//     typeof model.id === 'string' && model.id.startsWith('model_')
//       ? parseInt(model.id.replace('model_', ''), 10)
//       : parseInt(model.id, 10);

//   return {
//     created_time: model.createdAt || model.created_time,
//     description: model.description,
//     file_name: model.fileName || model.file_name || '',
//     labels: (model.labels || []).map(convertLegacyLabelToAPI),
//     model_id: isNaN(modelId) ? Date.now() : modelId,
//     model_name: model.name,
//     size: model.size,
//     status: model.status,
//     task: model.task || model.type,
//     updated_time: model.updatedAt || model.updated_time,
//   };
// }

export const modelService = {
  async createModel(file: File, modelData: Partial<CreateModelRequest>) {
    const formData = new FormData();
    formData.append('model_file', file);
    formData.append('model_id', String(modelData.model_id || Date.now()));
    formData.append('model_name', modelData.model_name || file.name);
    formData.append('file_name', modelData.file_name || file.name);
    formData.append('labels', modelData.labels || '[]');

    try {
      const { data } = await clients.v1.private.post('/models', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      return convertModelFromAPI(data);
    } catch (error) {
      // If we're in mock mode or the API is unavailable, use mock implementation
      if (USE_MOCK_API || ErrorService.isNetworkError(error)) {
        console.log('Using mock model creation');
        await new Promise((resolve) => setTimeout(resolve, 1000));

        const mockModel: Model = {
          created_time: new Date().toISOString(),
          file_name: file.name,
          labels: JSON.parse(modelData.labels || '[]'),
          model_id: Date.now(),
          model_name: modelData.model_name || file.name,
          size: file.size,
          status: 'active',
          task: 'trafficStatistics',
        };

        MOCK_MODELS.push(mockModel);
        return convertModelFromAPI(mockModel);
      }
      // Re-throw the error if it's not a network error and we're not in mock mode
      throw error;
    }
  },

  async deleteModel(id: string) {
    const modelId = id.replace('model_', '');

    try {
      await clients.v1.private.delete(`/models/${modelId}`);
    } catch (error) {
      // If we're in mock mode or the API is unavailable, use mock implementation
      if (USE_MOCK_API || ErrorService.isNetworkError(error)) {
        console.log('Using mock model deletion');
        const index = MOCK_MODELS.findIndex((model) => model.model_id === parseInt(modelId, 10));
        if (index !== -1) {
          MOCK_MODELS.splice(index, 1);
        }
      } else {
        // Re-throw the error if it's not a network error and we're not in mock mode
        throw error;
      }
    }
  },

  async getModel(id: string) {
    const modelId = id.replace('model_', '');

    try {
      const { data } = await clients.v1.private.get(`/models/${modelId}`);
      return convertModelFromAPI(data);
    } catch (error) {
      // If we're in mock mode or the API is unavailable, use mock implementation
      if (USE_MOCK_API || ErrorService.isNetworkError(error)) {
        console.log('Using mock model fetch');
        const model = MOCK_MODELS.find((m) => m.model_id === parseInt(modelId, 10));
        if (!model) throw new Error('Model not found');
        return convertModelFromAPI(model);
      }
      // Re-throw the error if it's not a network error and we're not in mock mode
      throw error;
    }
  },

  async getModels() {
    try {
      const { data } = await clients.v1.private.get('/models');
      return data.map(convertModelFromAPI);
    } catch (error) {
      // If we're in mock mode or the API is unavailable, use mock implementation
      if (USE_MOCK_API || ErrorService.isNetworkError(error)) {
        console.log('Using mock models list');
        return getMockModels();
      }
      // Re-throw the error if it's not a network error and we're not in mock mode
      throw error;
    }
  },

  async updateModel(id: string, updateData: UpdateModelRequest) {
    const modelId = id.replace('model_', '');

    try {
      const { data } = await clients.v1.private.patch(`/models/${modelId}`, {
        labels: updateData.labels.map(convertLegacyLabelToAPI),
      });
      return convertModelFromAPI(data);
    } catch (error) {
      // If we're in mock mode or the API is unavailable, use mock implementation
      if (USE_MOCK_API || ErrorService.isNetworkError(error)) {
        console.log('Using mock model update');
        await new Promise((resolve) => setTimeout(resolve, 1000));

        const modelIndex = MOCK_MODELS.findIndex((model) => model.model_id === parseInt(modelId, 10));
        if (modelIndex === -1) {
          throw new Error('Model not found');
        }

        MOCK_MODELS[modelIndex] = {
          ...MOCK_MODELS[modelIndex],
          labels: updateData.labels.map(convertLegacyLabelToAPI),
          updated_time: new Date().toISOString(),
        };

        return convertModelFromAPI(MOCK_MODELS[modelIndex]);
      }
      // Re-throw the error if it's not a network error and we're not in mock mode
      throw error;
    }
  },

  async uploadModel(file: File, config?: { name?: string; labels?: ModelLabel[] }) {
    // This uses the createModel endpoint with file upload
    // Note: Progress tracking would be implemented if the API supported it
    return this.createModel(file, {
      file_name: file.name,
      labels: JSON.stringify(config?.labels || []),
      model_name: config?.name || file.name.replace(/\.[^/.]+$/, ''),
    });
  },
};

// Mock data for development - Updated to match API structure
export const MOCK_MODELS: Model[] = [
  // Traffic Statistics Models
  {
    created_time: '2024-06-10T09:30:00Z',
    description: 'Basic vehicle detection model for traffic monitoring',
    file_name: 'traffic_vehicle_detector_v1.onnx',
    labels: [
      {
        area_threshold: 1024,
        color: '#FF6B6B',
        confidence: 0.75,
        enabled: true,
        height_threshold: 32,
        label: 'vehicle',
        width_threshold: 32,
      },
    ],
    model_id: 1,
    model_name: 'Traffic Vehicle Detector v1.0',
    size: 8500000,
    status: 'active',
    task: 'trafficStatistics',
  },
  {
    created_time: '2024-06-11T10:00:00Z',
    description: 'Enhanced vehicle detection with improved accuracy',
    file_name: 'traffic_vehicle_detector_v2.onnx',
    labels: [
      {
        area_threshold: 1024,
        color: '#FF6B6B',
        confidence: 0.75,
        enabled: true,
        height_threshold: 32,
        label: 'vehicle',
        width_threshold: 32,
      },
    ],
    model_id: 2,
    model_name: 'Traffic Vehicle Detector v2.0',
    size: 12000000,
    status: 'active',
    task: 'trafficStatistics',
  },
  {
    created_time: '2024-06-12T11:30:00Z',
    description: 'High-speed vehicle detection for highway monitoring',
    file_name: 'highway_vehicle_detector_v1.5.onnx',
    labels: [
      {
        area_threshold: 1024,
        color: '#FF6B6B',
        confidence: 0.75,
        enabled: true,
        height_threshold: 32,
        label: 'vehicle',
        width_threshold: 32,
      },
    ],
    model_id: 3,
    model_name: 'Highway Vehicle Detector v1.5',
    size: 10500000,
    status: 'active',
    task: 'trafficStatistics',
  },
  {
    created_time: '2024-06-13T12:00:00Z',
    description: 'All-weather vehicle detection with night vision',
    file_name: 'all_weather_vehicle_detector_v3.pt',
    labels: [
      {
        area_threshold: 1024,
        color: '#FF6B6B',
        confidence: 0.75,
        enabled: true,
        height_threshold: 32,
        label: 'vehicle',
        width_threshold: 32,
      },
    ],
    model_id: 4,
    model_name: 'All-Weather Vehicle Detector v3.0',
    size: 15000000,
    status: 'active',
    task: 'trafficStatistics',
  },

  // Train Detection Models
  {
    created_time: '2024-06-14T13:00:00Z',
    description: 'Basic rail transit detection for urban transport',
    file_name: 'urban_rail_detector_v1.onnx',
    labels: [
      {
        area_threshold: 8000,
        color: '#FF6B6B',
        confidence: 0.85,
        enabled: true,
        height_threshold: 80,
        label: 'train',
        width_threshold: 100,
      },
      {
        area_threshold: 6000,
        color: '#4ECDC4',
        confidence: 0.8,
        enabled: true,
        height_threshold: 70,
        label: 'subway',
        width_threshold: 90,
      },
      {
        area_threshold: 10000,
        color: '#45B7D1',
        confidence: 0.9,
        enabled: true,
        height_threshold: 90,
        label: 'high_speed_rail',
        width_threshold: 120,
      },
    ],
    model_id: 5,
    model_name: 'Urban Rail Detector v1.0',
    size: 35000000,
    status: 'active',
    task: 'trainDetection',
  },
  {
    created_time: '2024-06-15T14:00:00Z',
    description: 'Advanced rail transit with multi-class support',
    file_name: 'multi_rail_detector_v2.pt',
    labels: [
      {
        area_threshold: 8000,
        color: '#FF6B6B',
        confidence: 0.85,
        enabled: true,
        height_threshold: 80,
        label: 'train',
        width_threshold: 100,
      },
      {
        area_threshold: 6000,
        color: '#4ECDC4',
        confidence: 0.8,
        enabled: true,
        height_threshold: 70,
        label: 'subway',
        width_threshold: 90,
      },
      {
        area_threshold: 10000,
        color: '#45B7D1',
        confidence: 0.9,
        enabled: true,
        height_threshold: 90,
        label: 'high_speed_rail',
        width_threshold: 120,
      },
    ],
    model_id: 6,
    model_name: 'Multi-Rail Detector v2.0',
    size: 45000000,
    status: 'active',
    task: 'trainDetection',
  },
];

function getMockModels() {
  return MOCK_MODELS.map(convertModelFromAPI);
}
