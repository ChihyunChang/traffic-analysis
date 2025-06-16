import type { ModelPaginationParams, PaginatedResponse } from '../../types/pagination';
import { USE_MOCK_API } from '../config/mock-config';
import { ErrorService } from '../errors';
import type { Model as UIModel } from '../store/model-store';
import type { CreateModelRequest, Model, ModelLabel, UIModelLabel,UpdateModelRequest } from '../validator/model';
import { ModelKind, toUILabel } from '../validator/model';
import { clients } from './index';

// Type for API response that may have incorrect format or missing fields
type APILabelVariant = {
  // Required fields
  label: string;
  color: string;
  confidence: number;
  width_threshold?: number;
  height_threshold?: number;

  // Optional fields
  area_threshold?: number;
  enabled?: boolean;
  categorize?: 'special_vehicle' | 'construction_vehicle';

  // Incorrect camelCase fields (from buggy API)
  widthThreshold?: number;
  heightThreshold?: number;
  areaThreshold?: number;

  // Alternative name field
  name?: string;
};

// Type guard to check if label has snake_case fields
function hasSnakeCaseFields(label: APILabelVariant): boolean {
  return typeof label.width_threshold === 'number' && typeof label.height_threshold === 'number';
}

// Type guard to check if label has camelCase fields
function hasCamelCaseFields(label: APILabelVariant): boolean {
  return typeof label.widthThreshold === 'number' && typeof label.heightThreshold === 'number';
}

// Helper to convert between API and UI model formats
function convertModelFromAPI(
  apiModel: Model
): UIModel {
  // Handle case where labels might be a string (JSON) or missing
  let labelsArray = apiModel.labels;

  // If labels is a string, try to parse it
  if (typeof apiModel.labels === 'string') {
    try {
      labelsArray = JSON.parse(apiModel.labels);
    } catch {
      labelsArray = [];
    }
  }

  // If labels is null, undefined, or not an array, set to empty array
  if (!labelsArray || !Array.isArray(labelsArray)) {
    labelsArray = [];
  }


  // Convert labels from ModelLabel[] to UIModelLabel[]
  const uiLabels = labelsArray.map((label: APILabelVariant | ModelLabel | UIModelLabel, index: number) => {
    const apiLabel = label as APILabelVariant;

    // Determine the correct field values based on what's available
    let widthThreshold: number;
    let heightThreshold: number;
    let areaThreshold: number;
    let labelName: string;

    // Check which format we have
    if (hasSnakeCaseFields(apiLabel)) {
      // Correct snake_case format - use toUILabel for proper conversion
      const properAPILabel = {
        area_threshold: apiLabel.area_threshold,
        categorize: apiLabel.categorize,
        color: apiLabel.color,
        confidence: apiLabel.confidence,
        enabled: apiLabel.enabled,
        height_threshold: apiLabel.height_threshold!,
        label: apiLabel.label,
        width_threshold: apiLabel.width_threshold!,
      };
      return toUILabel(properAPILabel, index);
    } else if (hasCamelCaseFields(apiLabel)) {
      // Incorrect camelCase format from buggy API
      widthThreshold = apiLabel.widthThreshold!;
      heightThreshold = apiLabel.heightThreshold!;
      areaThreshold = apiLabel.areaThreshold ?? widthThreshold * heightThreshold;
      labelName = apiLabel.name || apiLabel.label || `Label ${index + 1}`;
    } else {
      // Missing required fields - use defaults
      widthThreshold = 32;
      heightThreshold = 32;
      areaThreshold = 1024;
      labelName = apiLabel.name || apiLabel.label || `Label ${index + 1}`;
    }

    // Create UI label with normalized data (for legacy/buggy formats)
    const uiLabel: UIModelLabel = {
      areaThreshold,
      color: apiLabel.color || '#FF6B6B',
      confidence: apiLabel.confidence || 0.75,
      enabled: apiLabel.enabled ?? true,
      heightThreshold,
      id: `label_${labelName.toLowerCase().replace(/\s+/g, '_')}`,
      name: labelName,
      widthThreshold,
    };

    return uiLabel;
  });

  return {
    createdAt: apiModel.created_time || new Date().toISOString(),
    creator: apiModel.created_user?.username,
    description: apiModel.description || '',
    fileName: apiModel.file_name,
    id: apiModel.id.toString(),
    labels: uiLabels,
    modelName: apiModel.model_name,
    model_kind: apiModel.model_kind,
    name: apiModel.name || apiModel.model_name,
    updatedAt: apiModel.updated_time,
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
//     labels: model.labels || [],
//     id: isNaN(modelId) ? Date.now() : modelId,
//     model_name: model.name,
//     status: model.status,
//     task: model.task || model.type,
//     updated_time: model.updatedAt || model.updated_time,
//   };
// }

export const modelService = {
  /**
   * Creates a new model by uploading a file and metadata to the API.
   * Based on OpenAPI spec: POST /models requires model_file, model_id, model_name, file_name, labels
   *
   * Flow:
   * 1. ModelParser extracts model_id from uploaded file's config (if available)
   * 2. UI passes the extracted model_id to this function
   * 3. If no model_id was found in the file, generate a valid one
   * 4. Send FormData with all required fields per OpenAPI spec
   */
  async createModel(file: File, modelData: Omit<CreateModelRequest, 'model_file'>) {
    // All fields are required per OpenAPI spec, but TypeScript already enforces this
    const formData = new FormData();
    
    // Add the file first
    formData.append('model_file', file);
    
    // Add all required fields from API spec in the exact order from curl example
    formData.append('name', modelData.name);
    formData.append('model_kind', modelData.model_kind);
    formData.append('model_id', String(modelData.model_id));
    formData.append('model_name', modelData.model_name);
    formData.append('file_name', modelData.file_name);
    formData.append('labels', modelData.labels);
    formData.append('licenses_id', modelData.licenses_id);
    
    // Add description field (required by API, can be empty)
    formData.append('description', modelData.description || '');

    try {
      const { data } = await clients.v1.private.post('/models', formData);
      return convertModelFromAPI(data);
    } catch (error) {
      // If we're in mock mode or the API is unavailable, use mock implementation
      if (USE_MOCK_API || ErrorService.isNetworkError(error)) {
        await new Promise((resolve) => setTimeout(resolve, 1000));

        // model_id must come from the uploaded file
        if (!modelData.model_id) {
          throw new Error(
            'model_id is required and must be extracted from the uploaded model file'
          );
        }

        const mockModel: Model = {
          created_time: new Date().toISOString(),
          file_name: file.name,
          id: modelData.model_id,
          labels: JSON.parse(modelData.labels || '[]'),
          model_kind: modelData.model_kind,
          model_name: modelData.model_name || file.name,
          status: 'active',
        };

        MOCK_MODELS.push(mockModel);
        return convertModelFromAPI(mockModel);
      }
      // Re-throw the error if it's not a network error and we're not in mock mode
      throw error;
    }
  },

  async deleteModel(id: string) {
    const modelId = id;

    try {
      await clients.v1.private.delete(`/models/${modelId}`);
    } catch (error) {
      // If we're in mock mode or the API is unavailable, use mock implementation
      if (USE_MOCK_API || ErrorService.isNetworkError(error)) {
        const index = MOCK_MODELS.findIndex(
          (model) => model.id.toString() === modelId || model.id === parseInt(modelId, 10)
        );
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
    const modelId = id;

    try {
      const { data } = await clients.v1.private.get(`/models/${modelId}`);
      const converted = convertModelFromAPI(data);
      return converted;
    } catch (error) {
      // If we're in mock mode or the API is unavailable, use mock implementation
      if (USE_MOCK_API || ErrorService.isNetworkError(error)) {
        const model = MOCK_MODELS.find(
          (m) => m.id.toString() === modelId || m.id === parseInt(modelId, 10)
        );
        if (!model) {
          throw new Error('Model not found');
        }
        const converted = convertModelFromAPI(model);
        return converted;
      }
      // Re-throw the error if it's not a network error and we're not in mock mode
      throw error;
    }
  },

  async getModels() {
    try {
      const { data } = await clients.v1.private.get('/models');

      // Handle paginated response
      const models = data.results || data;

      const converted = models.map(convertModelFromAPI);
      return converted;
    } catch (error) {
      // If we're in mock mode or the API is unavailable, use mock implementation
      if (USE_MOCK_API || ErrorService.isNetworkError(error)) {
        const mockData = getMockModels();
        return mockData;
      }
      // Re-throw the error if it's not a network error and we're not in mock mode
      throw error;
    }
  },

  async getModelsPaginated(params: ModelPaginationParams = {}): Promise<PaginatedResponse<UIModel>> {
    try {
      const { data } = await clients.v1.private.get('/models', { params });

      // Handle both paginated and non-paginated responses
      if (data.results) {
        // Paginated response
        const converted = data.results.map(convertModelFromAPI);
        return {
          count: data.count,
          next: data.next,
          previous: data.previous,
          results: converted,
        };
      } else {
        // Non-paginated response (fallback)
        const converted = data.map(convertModelFromAPI);
        return {
          count: converted.length,
          next: null,
          previous: null,
          results: converted,
        };
      }
    } catch (error) {
      // If we're in mock mode or the API is unavailable, use mock implementation
      if (USE_MOCK_API || ErrorService.isNetworkError(error)) {
        const mockData = getMockModels();
        
        // Apply client-side filtering for mock data
        let filteredModels = mockData;
        
        if (params.name) {
          filteredModels = mockData.filter(model => 
            model.name.toLowerCase().includes(params.name!.toLowerCase()) ||
            model.modelName?.toLowerCase().includes(params.name!.toLowerCase())
          );
        }
        
        if (params.model_kind) {
          filteredModels = filteredModels.filter(model => 
            model.model_kind === params.model_kind
          );
        }
        
        // Apply pagination for mock data
        const page = parseInt(params.page || '1', 10);
        const pageSize = params.page_size === 'all' ? filteredModels.length : parseInt(params.page_size || '10', 10);
        const startIndex = (page - 1) * pageSize;
        const endIndex = params.page_size === 'all' ? filteredModels.length : startIndex + pageSize;
        const paginatedModels = filteredModels.slice(startIndex, endIndex);
        
        return {
          count: filteredModels.length,
          next: endIndex < filteredModels.length ? `page=${page + 1}` : null,
          previous: page > 1 ? `page=${page - 1}` : null,
          results: paginatedModels,
        };
      }
      // Re-throw the error if it's not a network error and we're not in mock mode
      throw error;
    }
  },

  async updateModel(id: string, updateData: UpdateModelRequest) {
    const modelId = id;

    try {
      // PATCH /models/{id} endpoint per OpenAPI spec
      const { data } = await clients.v1.private.patch(`/models/${modelId}`, updateData);
      return convertModelFromAPI(data);
    } catch (error) {
      // If we're in mock mode or the API is unavailable, use mock implementation
      if (USE_MOCK_API || ErrorService.isNetworkError(error)) {
        await new Promise((resolve) => setTimeout(resolve, 1000));

        const modelIndex = MOCK_MODELS.findIndex(
          (model) => model.id.toString() === modelId || model.id === parseInt(modelId, 10)
        );
        if (modelIndex === -1) {
          throw new Error('Model not found');
        }

        MOCK_MODELS[modelIndex] = {
          ...MOCK_MODELS[modelIndex],
          ...(updateData.labels && { labels: updateData.labels }),
          ...(updateData.name && { name: updateData.name }), // Updated to use 'name' field per OpenAPI spec
          updated_time: new Date().toISOString(),
        };

        return convertModelFromAPI(MOCK_MODELS[modelIndex]);
      }
      // Re-throw the error if it's not a network error and we're not in mock mode
      throw error;
    }
  },

  async uploadModel(file: File, config?: { name?: string; labels?: ModelLabel[]; modelId?: number; licenses_id?: string }) {
    // This uses the createModel endpoint with file upload
    // Note: Progress tracking would be implemented if the API supported it
    if (!config?.modelId) {
      throw new Error('model_id must be extracted from the uploaded model file');
    }
    if (!config?.licenses_id) {
      throw new Error('licenses_id is required');
    }
    
    return this.createModel(file, {
      file_name: file.name,
      labels: JSON.stringify(config?.labels || []),
      licenses_id: config.licenses_id,
      model_id: config.modelId,
      model_kind: ModelKind.TrafficStatistics, // Default, should be provided by caller
      model_name: config?.name || file.name.replace(/\.[^/.]+$/, ''),
      name: config?.name || file.name.replace(/\.[^/.]+$/, ''),
    });
  },
};

// Mock data for development - Updated to match API structure
export const MOCK_MODELS: Model[] = [
  // Traffic Statistics Models
  {
    created_time: '2024-06-10T09:30:00Z',
    created_user: {
      id: '2ccbb086-3cf5-458e-b992-090fa12cf6bc',
      username: 'john.doe',
    },
    description: 'Basic vehicle detection model for traffic monitoring',
    file_name: 'traffic_vehicle_detector_v1.onnx',
    id: 1,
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
    model_kind: 'traffic_statistics',
    model_name: 'Traffic Vehicle Detector v1.0',
    name: 'intersection_1_Object Detection (details)', // Inference name
    status: 'active',
  },
  {
    created_time: '2024-06-11T10:00:00Z',
    created_user: {
      id: '3ddcc197-4df6-569f-c103-1a1gb23dg7cd',
      username: 'jane.smith',
    },
    description: 'Enhanced vehicle detection with improved accuracy',
    file_name: 'traffic_vehicle_detector_v2.onnx',
    id: 2,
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
    model_kind: 'traffic_statistics',
    model_name: 'Traffic Vehicle Detector v2.0',
    status: 'active',
    updated_time: '2024-12-05T15:30:00Z',
  },
  {
    created_time: '2024-06-12T11:30:00Z',
    created_user: {
      id: '4eedd208-5eg7-67ag-d214-2b2hc34eh8de',
      username: 'mike.wilson',
    },
    description: 'High-speed vehicle detection for highway monitoring',
    file_name: 'highway_vehicle_detector_v1.5.onnx',
    id: 3,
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
    model_kind: 'traffic_statistics',
    model_name: 'Highway Vehicle Detector v1.5',
    status: 'active',
  },
  {
    created_time: '2024-06-13T12:00:00Z',
    description: 'All-weather vehicle detection with night vision',
    file_name: 'all_weather_vehicle_detector_v3.pt',
    id: 4,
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
    model_kind: 'traffic_statistics',
    model_name: 'All-Weather Vehicle Detector v3.0',
    status: 'active',
    updated_time: '2024-12-06T08:45:00Z',
  },

  // Train Detection Models
  {
    created_time: '2024-06-14T13:00:00Z',
    created_user: {
      id: '5ffee319-6fh8-78bh-e325-3c3id45fi9ef',
      username: 'sarah.johnson',
    },
    description: 'Basic rail transit detection for urban transport',
    file_name: 'urban_rail_detector_v1.onnx',
    id: 5,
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
    model_kind: 'train_detection',
    model_name: 'Urban Rail Detector v1.0',
    status: 'active',
  },
  {
    created_time: '2024-06-15T14:00:00Z',
    description: 'Advanced rail transit with multi-class support',
    file_name: 'multi_rail_detector_v2.pt',
    id: 6,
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
    model_kind: 'train_detection',
    model_name: 'Multi-Rail Detector v2.0',
    status: 'active',
    updated_time: '2024-12-04T11:20:00Z',
  },
];

function getMockModels() {
  return MOCK_MODELS.map(convertModelFromAPI);
}
