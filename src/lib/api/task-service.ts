import type { AxiosRequestConfig } from 'axios';

import type { 
  CreateTaskRequest, 
  Task as APITask, 
  TasksResponse, 
  UpdateTaskRequest 
} from '../../types/api';
import type { PaginatedResponse, TaskPaginationParams } from '../../types/pagination';
import type { Task as UITask } from '../../types/task';
import { USE_MOCK_API } from '../config/mock-config';
import { api } from './index';
import { getTaskWebSocketUrl } from './websocket';

// Map UI task creation to API format
function mapToAPITask(taskData: Partial<UITask>): CreateTaskRequest {
  return {
    folder: taskData.localPath || '/',
    kind: taskData.taskType === 'traffic_statistics' ? 'intersection' : 'train',
    licenses_id: 1,
    recipes_id: taskData.recipeId ? parseInt(taskData.recipeId.replace('recipe-', '')) : 1, // Default license ID - should be provided by UI
    task_directly: false
  };
}

// Map API task to UI format
function mapFromAPITask(apiTask: APITask): UITask {
  return {
    createdAt: apiTask.created_time,
    description: apiTask.description || '',
    id: apiTask.id.toString(),
    
localPath: apiTask.folder,
    

name: apiTask.name, 
    // API doesn't provide progress
priority: 'medium', 
    progress: 0,
    
recipeId: apiTask.recipes_id.toString(),
    
recipeName: '',
    
resultType: apiTask.kind === 'intersection' ? 'traffic_statistics' : 'train_detection', 
    
status: apiTask.status || 'pending', 
    
// API doesn't provide priority
taskType: apiTask.kind === 'intersection' ? 'traffic_statistics' : 'train_detection', 
    

userId: apiTask.created_user.id,
    


userName: apiTask.created_user.username,
    

// Would need to fetch recipe details
videoId: '',
    
// API doesn't provide video ID
videoName: '',
    
videoStreamUrl: getTaskWebSocketUrl(apiTask.id.toString()),
    // API doesn't provide video name
videoUrl: apiTask.folder
  };
}

export const taskService = {
  async createTask(taskData: Partial<UITask>, config?: AxiosRequestConfig): Promise<UITask> {
    if (USE_MOCK_API) {
      // Mock implementation for development
      const taskId = `task-${Date.now()}`;
      const newTask: UITask = {
        createdAt: new Date().toISOString(),
        description: taskData.description || "",
        id: taskId,
        localPath: taskData.localPath,
        name: taskData.name || "Untitled Task",
        priority: taskData.priority || "medium",
        progress: 0,
        recipeId: taskData.recipeId || "",
        recipeName: taskData.recipeName || "Unknown Recipe",
        resultType: taskData.taskType || "traffic_statistics",
        startedAt: new Date().toISOString(),
        status: "pending" as const,
        taskType: taskData.taskType || "traffic_statistics",
        userId: "user-1",
        userName: "Admin User",
        videoId: taskData.videoId || `video-${Date.now()}`,
        videoName: taskData.videoName || "Unknown Video",
        videoUrl: taskData.localPath,
      };

      MOCK_TASKS.push(newTask);
      return newTask;
    }

    // Real API call
    const apiTaskData = mapToAPITask(taskData);
    const { data } = await api.post<APITask>('/tasks', apiTaskData, config);
    return mapFromAPITask(data);
  },

  async deleteTask(taskId: string, config?: AxiosRequestConfig): Promise<void> {
    if (USE_MOCK_API) {
      // Mock implementation for development
      const index = MOCK_TASKS.findIndex((task) => task.id === taskId);
      if (index !== -1) {
        MOCK_TASKS.splice(index, 1);
      }
      return;
    }

    // Real API call
    await api.delete(`/tasks/${taskId}`, config);
  },

  async getTask(id: string): Promise<UITask> {
    if (USE_MOCK_API) {
      // Mock implementation for development
      let task = MOCK_TASKS.find((task) => task.id === id);
      
      // If not found and ID is numeric, try with "task-" prefix
      if (!task && /^\d+$/.test(id)) {
        const convertedId = `task-${id}`;
        task = MOCK_TASKS.find((task) => task.id === convertedId);
      }
      
      // If still not found and ID starts with "task-", try just the number
      if (!task && id.startsWith('task-')) {
        const numericId = id.replace('task-', '');
        task = MOCK_TASKS.find((task) => task.id === numericId);
      }
      
      if (!task) {
        throw new Error("Task not found");
      }
      
      return task;
    }

    const { data } = await api.get<APITask>(`/tasks/${id}`);
    return mapFromAPITask(data);
  },

  // Alias for getTask
  async getTaskById(taskId: string): Promise<UITask> {
    return this.getTask(taskId);
  },

  async getTasks(): Promise<UITask[]> {
    if (USE_MOCK_API) {
      // Mock implementation for development
      return MOCK_TASKS;
    }

    const { data } = await api.get<TasksResponse>('/tasks', {
      params: { page_size: 'all' }
    });
    return data.results.map(mapFromAPITask);
  },

  async getTasksPaginated(params: TaskPaginationParams = {}): Promise<PaginatedResponse<UITask>> {
    if (USE_MOCK_API) {
      // Mock implementation for development
      let filteredTasks = MOCK_TASKS;
      
      // Apply client-side filtering for mock data
      if (params.name) {
        filteredTasks = MOCK_TASKS.filter(task => 
          task.name.toLowerCase().includes(params.name!.toLowerCase())
        );
      }
      
      
      // Apply pagination for mock data
      const page = parseInt(params.page || '1', 10);
      const pageSize = params.page_size === 'all' ? filteredTasks.length : parseInt(params.page_size || '10', 10);
      const startIndex = (page - 1) * pageSize;
      const endIndex = params.page_size === 'all' ? filteredTasks.length : startIndex + pageSize;
      const paginatedTasks = filteredTasks.slice(startIndex, endIndex);
      
      return {
        count: filteredTasks.length,
        next: endIndex < filteredTasks.length ? `page=${page + 1}` : null,
        previous: page > 1 ? `page=${page - 1}` : null,
        results: paginatedTasks,
      };
    }

    const { data } = await api.get<TasksResponse>('/tasks', { params });
    
    // API should always return TasksResponse format
    return {
      count: data.count || 0,
      next: data.next || null,
      previous: data.previous || null,
      results: data.results.map(mapFromAPITask),
    };
  },

  async startTask(taskId: string, config?: AxiosRequestConfig): Promise<UITask> {
    if (USE_MOCK_API) {
      // Mock implementation for development
      const task = MOCK_TASKS.find((t) => t.id === taskId);
      if (!task) throw new Error("Task not found");

      const updatedTask = {
        ...task,
        progress: 5,
        startTime: new Date().toISOString(),
        startedAt: new Date().toISOString(),
        status: "running" as const,
      };

      // Update the mock task
      const index = MOCK_TASKS.findIndex((t) => t.id === taskId);
      if (index !== -1) {
        MOCK_TASKS[index] = updatedTask;
      }

      return updatedTask;
    }

    // Real API call
    await api.post(`/tasks/${taskId}/start`, undefined, config);
    const { data } = await api.get<APITask>(`/tasks/${taskId}`, config);
    return mapFromAPITask(data);
  },

  async stopTask(taskId: string, config?: AxiosRequestConfig): Promise<UITask> {
    if (USE_MOCK_API) {
      // Mock implementation for development
      const task = MOCK_TASKS.find((task) => task.id === taskId);
      if (!task) throw new Error("Task not found");

      const updatedTask = {
        ...task,
        endTime: new Date().toISOString(),
        status: "stopped" as const,
      };

      // Update the mock task
      const index = MOCK_TASKS.findIndex((t) => t.id === taskId);
      if (index !== -1) {
        MOCK_TASKS[index] = updatedTask;
      }

      return updatedTask;
    }

    // Real API call
    await api.post(`/tasks/${taskId}/stop`, undefined, config);
    const { data } = await api.get<APITask>(`/tasks/${taskId}`, config);
    return mapFromAPITask(data);
  },

  async updateTask(
    taskId: string,
    updateData: UpdateTaskRequest,
    config?: AxiosRequestConfig
  ): Promise<UITask> {
    if (USE_MOCK_API) {
      // Mock implementation for development
      const task = MOCK_TASKS.find((t) => t.id === taskId);
      if (!task) throw new Error("Task not found");

      const updatedTask = {
        ...task,
        ...updateData,
        updatedAt: new Date().toISOString(),
      };

      // Update the mock task
      const index = MOCK_TASKS.findIndex((t) => t.id === taskId);
      if (index !== -1) {
        MOCK_TASKS[index] = updatedTask;
      }

      return updatedTask;
    }

    // Real API call
    const { data } = await api.patch<APITask>(`/tasks/${taskId}`, updateData, config);
    return mapFromAPITask(data);
  },
};

// Mock data for development - unified structure
export const MOCK_TASKS: UITask[] = [
  {
    createdAt: "2023-05-10T14:25:00Z",
    description: "Analyzing traffic patterns at Main St intersection",
    endTime: "2023-05-10T15:15:00Z",
    id: "task-1",
    localPath: "/local/videos/traffic-sample.mp4",
    metrics: {
      detectionRate: 0.96,
      objectsCounted: 1245,
      processingFps: 24.7,
    },
    name: "Downtown Traffic Analysis",
    priority: "high" as const,
    progress: 100,
    recipeId: "recipe-1",
    recipeName: "市區主幹道交通流量監測",
    resultType: "traffic_statistics" as const,
    startTime: "2023-05-10T14:30:00Z",
    status: "completed" as const,
    taskType: "traffic_statistics" as const,
    userId: "user-1",
    userName: "Admin User",
    videoId: "video-1",
    videoName: "City Center Intersection",
    videoUrl: "/local/videos/traffic-sample.mp4",
  },
  {
    createdAt: "2023-05-20T09:40:00Z",
    description: "Monitoring vehicle flow on Highway 101",
    id: "task-2",
    localPath: "/local/videos/highway-sample.mp4",
    metrics: {
      detectionRate: 0.92,
      objectsCounted: 876,
      processingFps: 22.8,
    },
    name: "Highway Traffic Monitoring",
    priority: "medium" as const,
    progress: 68,
    recipeId: "recipe-2",
    recipeName: "十字路口車流分析",
    resultType: "traffic_statistics" as const,
    startTime: "2023-05-20T09:45:00Z",
    status: "running" as const,
    taskType: "traffic_statistics" as const,
    userId: "user-1",
    userName: "Admin User",
    videoId: "video-2",
    videoName: "Highway Traffic",
    videoUrl: "/local/videos/highway-sample.mp4",
  },
  {
    createdAt: "2023-05-21T10:30:00Z",
    description: "Monitoring mall parking lot usage",
    id: "task-3",
    localPath: "/local/videos/parking-lot.mp4",
    name: "Parking Lot Occupancy",
    priority: "low" as const,
    progress: 0,
    recipeId: "recipe-3",
    recipeName: "高速公路車流監測",
    resultType: "traffic_statistics" as const,
    status: "pending" as const,
    taskType: "traffic_statistics" as const,
    userId: "user-2",
    userName: "Analyst User",
    videoId: "video-3",
    videoName: "Parking Lot",
    videoUrl: "/local/videos/parking-lot.mp4",
  },
  {
    createdAt: "2023-05-19T16:15:00Z",
    description: "Analyzing pedestrian patterns at busy crosswalk",
    endTime: "2023-05-19T16:35:00Z",
    error: "Model inference failed: GPU memory allocation error",
    id: "task-4",
    localPath: "/local/videos/crosswalk.mp4",
    name: "Crosswalk Safety Analysis",
    priority: "high" as const,
    progress: 32,
    recipeId: "recipe-4",
    recipeName: "台北車站月台監測",
    resultType: "train_detection" as const,
    startTime: "2023-05-19T16:20:00Z",
    status: "failed" as const,
    taskType: "train_detection" as const,
    userId: "user-1",
    userName: "Admin User",
    videoId: "video-4",
    videoName: "Crosswalk",
    videoUrl: "/local/videos/crosswalk.mp4",
  },
  {
    createdAt: "2023-05-18T11:55:00Z",
    description: "Monitoring traffic patterns in school safety zone",
    endTime: "2023-05-18T12:22:00Z",
    id: "task-5",
    localPath: "/local/videos/school-zone.mp4",
    metrics: {
      objectsCounted: 246,
      processingFps: 26.1,
    },
    name: "School Zone Traffic",
    priority: "medium" as const,
    progress: 45,
    recipeId: "recipe-5",
    recipeName: "鐵路平交道安全監測",
    resultType: "train_detection" as const,
    startTime: "2023-05-18T12:00:00Z",
    status: "stopped" as const,
    taskType: "train_detection" as const,
    userId: "user-3",
    userName: "Manager User",
    videoId: "video-5",
    videoName: "School Zone",
    videoUrl: "/local/videos/school-zone.mp4",
  },
];