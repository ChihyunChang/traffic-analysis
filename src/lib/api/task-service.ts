import type { AxiosRequestConfig } from 'axios';

import type {
  CreateTaskRequest,
  Recipe as APIRecipe,
  Task as APITask,
  TasksResponse,
  TaskStatusResponse,
  UpdateTaskRequest,
} from '../../types/api';
import type { PaginatedResponse, TaskPaginationParams } from '../../types/pagination';
import type { Recipe } from '../../types/recipe';
import type { Task as UITask,TaskFilter, TaskStats } from '../../types/task';
import { handleError } from '../errors/error-handler';
import { parseAPIRecipeToUI } from '../recipe-parser';
import type { APIRecipeResponse } from '../validator/recipe';
import type {
  TaskRecipePoint,
  TaskRecipeRegion,
  TaskRecipeTrainDirection,
  TrafficStatisticsAnnotation,
  TrainDetectionAnnotation,
} from '../validator/task';
import { api } from './index';

// Map UI task creation to API format
function mapToAPITask(taskData: Partial<UITask>): CreateTaskRequest {
  return {
    description: taskData.description || '',
    folder: taskData.localPath || '/',
    kind: taskData.taskType === 'traffic_statistics' ? 'intersection' : 'train',
    licenses_id: 1,
    name: taskData.name || 'Untitled Task',
    recipes_id: taskData.recipeId ? parseInt(taskData.recipeId) : 1, // Use numeric recipe ID directly
    task_directly: false,
  };
}

// Map API task to UI format
function mapFromAPITask(apiTask: APITask): UITask {
  return {
    // Container port for websocket connection
    container_port: apiTask.container_port || undefined,

    createdAt: apiTask.created_time,

    created_time: apiTask.created_time,

    created_user: apiTask.created_user,

    created_user_id: apiTask.created_user_id,

    description: apiTask.description || '',

    finished_time: apiTask.finished_time || undefined,

    folder: apiTask.folder,

    id: apiTask.id.toString(),

    localPath: apiTask.folder,

    name: apiTask.name,

    // API doesn't provide progress in main endpoint, use status endpoint for progress
    priority: 'medium',

    progress: undefined,

    recipeId: apiTask.recipes_id.toString(),

    recipeName: '',

    // Will be updated by status polling
    recipes_id: apiTask.recipes_id,

    resultType: apiTask.kind === 'intersection' ? 'traffic_statistics' : 'train_detection',

    startTime: apiTask.start_time || undefined,

    start_time: apiTask.start_time || undefined,

    status: (() => {
      // Map API status to UI status
      if (!apiTask.status) {
        console.warn(`Task ${apiTask.id} has no status, defaulting to not_started`);
        return 'not_started';
      }
      // Convert to lowercase to handle variations in casing
      const normalizedStatus = apiTask.status.toLowerCase().replace(/\s+/g, '_');

      switch (normalizedStatus) {
        case 'not_started':
        case 'not_start':
        case 'notstarted':
          return 'not_started';
        case 'pending':
          return 'pending';
        case 'running':
          return 'running';
        case 'stopped':
          return 'stopped';
        case 'failed':
        case 'error':
          return 'failed';
        case 'completed':
        case 'complete':
        case 'finished':
        case 'done':
          return 'completed';
        default:
          console.warn(`Unknown task status: "${apiTask.status}", defaulting to not_started`);
          return 'not_started';
      }
    })(),

    // API doesn't provide priority
    taskType: apiTask.kind === 'intersection' ? 'traffic_statistics' : 'train_detection',

    updated_time: apiTask.updated_time,

    userId: apiTask.created_user.id,

    userName: apiTask.created_user.username,

    // Would need to fetch recipe details
    videoId: '',

    // API doesn't provide video ID
    videoName: '',

    videoStreamUrl: '', // WebSocket removed - will be replaced with new implementation
    // API doesn't provide video name
    videoUrl: apiTask.folder,
  };
}

export const taskService = {
  async createTask(taskData: Partial<UITask>, config?: AxiosRequestConfig): Promise<UITask> {
    try {
      // Real API call
      const apiTaskData = mapToAPITask(taskData);
      const { data } = await api.post<APITask>('/tasks', apiTaskData, config);
      return mapFromAPITask(data);
    } catch (error) {
      handleError(error, { action: 'create', resource: 'task' });
      throw error;
    }
  },

  async createTaskFromRecipe(recipeId: string, config?: AxiosRequestConfig): Promise<UITask> {
    try {
      // Create a task from a recipe and automatically start it
      const taskData: CreateTaskRequest = {
        description: `Automatically created from recipe ${recipeId}`,
        // Default license
        folder: '/',

        // Default folder
        kind: 'intersection',

        licenses_id: 1,

        name: `Task from Recipe ${recipeId}`,
        recipes_id: parseInt(recipeId), // Default kind, should be determined by recipe
        task_directly: true, // Start immediately
      };

      const { data } = await api.post<APITask>('/tasks', taskData, config);
      const task = mapFromAPITask(data);

      // If task was created but not started, start it
      if (task.status === 'not_started' || task.status === 'pending') {
        return this.startTask(task.id.toString(), config);
      }

      return task;
    } catch (error) {
      handleError(error, { action: 'create from recipe', resource: 'task' });
      throw error;
    }
  },

  async deleteTask(taskId: string, config?: AxiosRequestConfig): Promise<void> {
    try {
      // Real API call
      await api.delete(`/tasks/${taskId}`, config);
    } catch (error) {
      handleError(error, { action: 'delete', resource: 'task' });
      throw error;
    }
  },

  // Download task results
  async downloadTaskResults(taskId: string): Promise<{ blob: Blob; filename?: string }> {
    try {
      const response = await api.get(`/tasks/${taskId}/download`, {
        responseType: 'blob',
      });

      // Try to get filename from Content-Disposition header
      let filename: string | undefined;
      const contentDisposition = response.headers['content-disposition'];
      if (contentDisposition) {
        const filenameMatch = contentDisposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/);
        if (filenameMatch && filenameMatch[1]) {
          filename = filenameMatch[1].replace(/['"]/g, '');
        }
      }

      return { blob: response.data, filename };
    } catch (error) {
      handleError(error, { action: 'download results', resource: 'task' });
      throw error;
    }
  },

  async getTask(id: string): Promise<UITask> {
    try {
      const { data } = await api.get<APITask>(`/tasks/${id}`);
      return mapFromAPITask(data);
    } catch (error) {
      handleError(error, { action: 'fetch', resource: 'task' });
      throw error;
    }
  },

  // Alias for getTask
  async getTaskById(taskId: string): Promise<UITask> {
    return this.getTask(taskId);
  },

  async getTaskRecipe(taskId: string, config?: AxiosRequestConfig): Promise<Recipe> {
    // Real API call to get task-specific recipe
    try {
      // The API returns the recipe data in the APIRecipe format from the backend
      const { data } = await api.get<APIRecipe>(`/tasks/${taskId}/get_recipe_info`, config);

      // Check if data is valid
      if (!data) {
        throw new Error('No recipe data returned from API');
      }

      // Get the frame/image URL - construct it based on the actual API pattern
      // Format: /api/v1/images/recipes/{id}/{id}.jpg
      const frameUrl = data.frame ? `/api/v1/images/${data.frame}` : '';

      // Convert API Recipe to APIRecipeResponse format for parser
      const apiRecipeResponse: APIRecipeResponse = {
        annotations: data.annotations || undefined,
        created_time: data.created_time || new Date().toISOString(),
        created_user: data.created_user || undefined,
        description: data.description || undefined,
        frame: frameUrl,
        id: data.id || 0,
        // Use the correctly formatted frame URL
        labels: data.model?.labels || [],

        modelops_id: data.model?.model_id || 0,

        name: data.name || `Recipe ${data.id}`,

        // Not provided in this API response
// Include params from the API response - handle type conversion
params: data.params && typeof data.params === 'object' && !Array.isArray(data.params) 
          ? {
              determination_method: data.params.determination_method as 'center' | 'bottom_center' | 'any_corner_point' | undefined,
              frame_step: data.params.frame_step,
            }
          : undefined,

        

recipe_kind: data.recipe_kind || 'train_detection_tra',
        

roi: undefined, 
        
        
        updated_time: data.updated_time || new Date().toISOString(),
      };

      // Use the existing parser to convert to UI Recipe format
      const recipeResponse = parseAPIRecipeToUI(apiRecipeResponse);

      // Parse annotations from the raw API data to get regions/points
      let regions: TaskRecipeRegion[] = [];
      let points: TaskRecipePoint[] | undefined = undefined;
      let trainDirections: TaskRecipeTrainDirection | undefined = undefined;

      if (data.annotations) {
        if (data.recipe_kind?.includes('train_detection')) {
          // Type cast annotations as TrainDetectionAnnotation
          const trainAnnotations = data.annotations as unknown as TrainDetectionAnnotation;

          // Train detection has points and direction
          points = trainAnnotations.points || [];
          trainDirections = trainAnnotations.direction
            ? {
                lowerbound: trainAnnotations.direction.right === 'up' ? 'upward' : 'downward',
                upperbound: trainAnnotations.direction.left === 'up' ? 'upward' : 'downward',
              }
            : undefined;

          // Create a region from the points for train detection
          if (points && points.length > 0) {
            regions = [
              {
                color: trainAnnotations.color || '#fa9c46',
                id: 'detection-area',
                name: 'Detection Area',
                points: points, // Use color from API or fallback
              },
            ];
          }
        } else if ('regions' in data.annotations) {
          // Type cast annotations as TrafficStatisticsAnnotation
          const trafficAnnotations = data.annotations as unknown as TrafficStatisticsAnnotation;

          // Traffic statistics has regions
          if (trafficAnnotations.regions) {
            regions = trafficAnnotations.regions.map((region, index) => ({
              color: region.color,
              id: region.id || `region-${index}`,
              name: region.name || `Region ${index + 1}`,
              points: region.points || [],
              roadType: region.roadType,
            }));
          }
        }
      }

      // Convert RecipeResponse to Recipe type
      const recipe: Recipe = {
        activeUsedTasksCount: recipeResponse.activeUsedTasksCount,
        classFilter: recipeResponse.classFilter,
        confidenceThreshold: recipeResponse.confidenceThreshold,
        connections: recipeResponse.connections,
        createdAt: recipeResponse.createdAt,

        createdBy: recipeResponse.createdBy,

        description: recipeResponse.description,

        enableTracking: recipeResponse.enableTracking,

        extractedFrame: frameUrl,

        // Use the correctly formatted frame URL
        extractedFrameTime: recipeResponse.extractedFrameTime,

        id: recipeResponse.id,

        inferenceStep: recipeResponse.inferenceStep,

        // modelConfig - map from API response structure
        modelConfig: data.model
          ? {
              id: data.model.model_id.toString(),
              labels: data.model.labels.map((label) => ({
                areaThreshold: label.area_threshold,
                color: label.color,

                confidence: label.confidence,

                enabled: true,

                heightThreshold: label.height_threshold,

                id: label.label || '',
                // API uses 'label' field as the id
                name: label.label || '',
                widthThreshold: label.width_threshold, // Default to enabled
              })),
              name: data.model.model_name,
            }
          : undefined,

        modelId: recipeResponse.modelId,

        modelName: recipeResponse.modelName,

        name: recipeResponse.name,

        // Include params from the parsed recipe response
params: recipeResponse.params,

        
points: points || recipeResponse.points,

        
regions: regions.length > 0 ? regions : recipeResponse.regions || [],

        
roadType: recipeResponse.roadType,

        
status: recipeResponse.status || 'active',

        
taskType: recipeResponse.taskType,
        
totalUsedTasksCount: recipeResponse.totalUsedTasksCount,
        
trainDirections: trainDirections || recipeResponse.trainDirections,
        
updatedAt: recipeResponse.updatedAt,
        
videoId: recipeResponse.videoId,
        
        
        videoName: recipeResponse.videoName,
      };

      return recipe;
    } catch (error) {
      handleError(error, { action: 'fetch recipe', resource: 'task' });
      throw error;
    }
  },

  async getTaskStats(): Promise<TaskStats> {
    try {
      // Get all tasks to calculate stats
      const tasks = await this.getTasks();

      const stats: TaskStats = {
        completed: 0,
        failed: 0,
        not_started: 0,
        pending: 0,
        running: 0,
        stopped: 0,
        total: tasks.length,
      };

      tasks.forEach((task) => {
        if (task.status === 'not_started') stats.not_started++;
        if (task.status === 'pending') stats.pending++;
        if (task.status === 'running') stats.running++;
        if (task.status === 'completed') stats.completed++;
        if (task.status === 'failed') stats.failed++;
        if (task.status === 'stopped') stats.stopped++;
      });

      return stats;
    } catch (error) {
      handleError(error, { action: 'fetch stats', resource: 'task' });
      throw error;
    }
  },

  async getTaskStatus(taskId: string, config?: AxiosRequestConfig): Promise<TaskStatusResponse> {
    try {
      // Call the status endpoint to get detailed progress information
      const { data } = await api.post<TaskStatusResponse>(`/tasks/${taskId}/status`, {}, config);
      return data;
    } catch (error) {
      handleError(error, { action: 'fetch status', resource: 'task' });
      throw error;
    }
  },

  async getTasks(filter?: TaskFilter): Promise<UITask[]> {
    try {
      const { data } = await api.get<TasksResponse>('/tasks', {
        params: {
          page_size: 'all',
          // Apply filters if provided
          ...(filter?.status && filter.status.length > 0 && { status: filter.status.join(',') }),
          ...(filter?.priority &&
            filter.priority.length > 0 && { priority: filter.priority.join(',') }),
          ...(filter?.search && { search: filter.search }),
          ...(filter?.userId && { user_id: filter.userId }),
          ...(filter?.dateRange && {
            created_after: filter.dateRange.from.toISOString(),
            created_before: filter.dateRange.to.toISOString(),
          }),
        },
      });
      return data.results.map(mapFromAPITask);
    } catch (error) {
      handleError(error, { action: 'fetch list', resource: 'tasks' });
      throw error;
    }
  },

  async getTasksPaginated(params: TaskPaginationParams = {}): Promise<PaginatedResponse<UITask>> {
    try {
      const { data } = await api.get<TasksResponse>('/tasks', { params });

      // API should always return TasksResponse format
      return {
        count: data.count || 0,
        next: data.next || null,
        previous: data.previous || null,
        results: data.results.map(mapFromAPITask),
      };
    } catch (error) {
      handleError(error, { action: 'fetch paginated list', resource: 'tasks' });
      throw error;
    }
  },

  async startTask(taskId: string, config?: AxiosRequestConfig): Promise<UITask> {
    try {
      // Real API call
      await api.post(`/tasks/${taskId}/start`, undefined, config);
      const { data } = await api.get<APITask>(`/tasks/${taskId}`, config);
      return mapFromAPITask(data);
    } catch (error) {
      handleError(error, { action: 'start', resource: 'task' });
      throw error;
    }
  },

  async stopTask(taskId: string, config?: AxiosRequestConfig): Promise<UITask> {
    try {
      // Real API call
      await api.post(`/tasks/${taskId}/stop`, undefined, config);
      const { data } = await api.get<APITask>(`/tasks/${taskId}`, config);
      return mapFromAPITask(data);
    } catch (error) {
      handleError(error, { action: 'stop', resource: 'task' });
      throw error;
    }
  },

  async updateTask(
    taskId: string,
    updateData: UpdateTaskRequest,
    config?: AxiosRequestConfig
  ): Promise<UITask> {
    try {
      // Real API call
      const { data } = await api.patch<APITask>(`/tasks/${taskId}`, updateData, config);
      return mapFromAPITask(data);
    } catch (error) {
      handleError(error, { action: 'update', resource: 'task' });
      throw error;
    }
  },
};
