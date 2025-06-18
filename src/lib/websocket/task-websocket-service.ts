import type { TaskStatus } from '@/types/task';

export interface TaskWebSocketMessage {
  type: 'task_status' | 'task_progress' | 'task_error' | 'task_completed' | 'system_status';
  taskId?: string;
  status?: TaskStatus;
  progress?: number;
  error?: string;
  data?: Record<string, unknown>;
  timestamp: string;
}

export interface TaskWebSocketOptions {
  url?: string;
  taskType?: 'train_detection' | 'traffic_statistics' | undefined;
  reconnectInterval?: number;
  maxReconnectAttempts?: number;
  heartbeatInterval?: number;
}

export type TaskWebSocketEventHandler = (message: TaskWebSocketMessage) => void;

export class TaskWebSocketService {
  private ws: WebSocket | null = null;
  private reconnectAttempts = 0;
  private reconnectTimer: NodeJS.Timeout | null = null;
  private heartbeatTimer: NodeJS.Timeout | null = null;
  private isConnecting = false;
  private shouldReconnect = true;

  private handlers: Map<string, Set<TaskWebSocketEventHandler>> = new Map();

  private options: Required<Omit<TaskWebSocketOptions, 'taskType'>> & {
    taskType?: 'train_detection' | 'traffic_statistics';
  } = {
    heartbeatInterval: 30000,
    maxReconnectAttempts: 5,
    reconnectInterval: 3000,
    taskType: undefined,
    url: '',
  };

  constructor(options?: TaskWebSocketOptions) {
    if (options) {
      this.options = { ...this.options, ...options };
    }
    // Set the URL based on task type if not explicitly provided
    if (!this.options.url) {
      this.options.url = this.getWebSocketUrl(this.options.taskType);
    }
    console.log('TaskWebSocketService constructor - taskType:', this.options.taskType);
    console.log('TaskWebSocketService constructor - url:', this.options.url);
  }

  private getWebSocketUrl(taskType?: 'train_detection' | 'traffic_statistics'): string {
    console.log('getWebSocketUrl called with taskType:', taskType);

    // Use specific WebSocket endpoints based on task type
    if (taskType === 'train_detection') {
      console.log('Using train detection WebSocket URL');
      return 'ws://192.168.2.22:6001/ws';
    } else if (taskType === 'traffic_statistics') {
      console.log('Using traffic statistics WebSocket URL');
      return 'ws://192.168.2.22:6002/ws';
    }

    // If no task type specified, throw error or return empty string
    console.warn('No task type specified for WebSocket connection');
    // Return empty string to prevent connection attempts without proper endpoint
    return '';
  }

  public connect(taskId?: string): Promise<void> {
    // taskId is kept for internal tracking but not sent to WebSocket URL
    return new Promise((resolve, reject) => {
      // If already connected, just resolve
      if (this.ws?.readyState === WebSocket.OPEN) {
        console.log('WebSocket already connected');
        resolve();
        return;
      }

      // If currently connecting, wait for the connection to complete
      if (this.isConnecting) {
        console.log('WebSocket connection already in progress, waiting...');
        // Wait for connection to complete or fail
        const checkConnection = setInterval(() => {
          if (!this.isConnecting) {
            clearInterval(checkConnection);
            if (this.ws?.readyState === WebSocket.OPEN) {
              resolve();
            } else {
              reject(new Error('Connection failed'));
            }
          }
        }, 100);
        return;
      }

      this.isConnecting = true;

      try {
        // Determine the URL based on task type if not set
        let url = this.options.url;
        if (!url || url === '') {
          url = this.getWebSocketUrl(this.options.taskType);
        }

        // If still no URL, reject the connection
        if (!url || url === '') {
          reject(new Error('No WebSocket URL available. Task type must be specified.'));
          return;
        }

        // Don't append taskId - the WebSocket endpoints don't use it
        const finalUrl = url;
        console.log('Connecting to WebSocket:', finalUrl, taskId ? `(Task: ${taskId})` : '(No task ID)');
        this.ws = new WebSocket(finalUrl);

        this.ws.onopen = () => {
          console.log('Task WebSocket connected');
          this.isConnecting = false;
          this.reconnectAttempts = 0;
          this.startHeartbeat();
          this.emit('system_status', {
            data: { connected: true },
            timestamp: new Date().toISOString(),
            type: 'system_status',
          });
          resolve();
        };

        this.ws.onmessage = (event) => {
          try {
            // Check if the data is a Blob (binary data like images)
            if (event.data instanceof Blob) {
              // Convert blob to base64 for image display
              const reader = new FileReader();
              reader.onload = () => {
                const base64 = reader.result as string;
                const message: TaskWebSocketMessage = {
                  data: { frame: base64 },
                  taskId, // Internal tracking only
                  timestamp: new Date().toISOString(),
                  type: 'task_progress',
                };
                this.handleMessage(message);
              };
              reader.readAsDataURL(event.data);
            } else {
              // Handle JSON messages
              const message: TaskWebSocketMessage = JSON.parse(event.data);
              this.handleMessage(message);
            }
          } catch (error) {
            console.error('Failed to parse WebSocket message:', error);
          }
        };

        this.ws.onclose = (event) => {
          console.log('Task WebSocket disconnected:', event.code, event.reason);
          this.isConnecting = false;
          this.stopHeartbeat();
          this.emit('system_status', {
            data: { connected: false },
            timestamp: new Date().toISOString(),
            type: 'system_status',
          });

          if (this.shouldReconnect && this.reconnectAttempts < this.options.maxReconnectAttempts) {
            this.scheduleReconnect(taskId); // Pass taskId for internal tracking
          }
        };

        this.ws.onerror = (error) => {
          console.error('Task WebSocket error:', error);
          this.isConnecting = false;

          if (this.reconnectAttempts === 0) {
            reject(new Error('Failed to connect to WebSocket'));
          }
        };
      } catch (error) {
        this.isConnecting = false;
        reject(error);
      }
    });
  }

  public disconnect(): void {
    console.log('Disconnecting WebSocket');
    this.shouldReconnect = false;
    this.isConnecting = false;
    this.clearReconnectTimer();
    this.stopHeartbeat();

    if (this.ws) {
      // Only close if not already closed or closing
      if (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING) {
        this.ws.close(1000, 'Normal closure');
      }
      this.ws = null;
    }
  }

  public isConnected(): boolean {
    return this.ws?.readyState === WebSocket.OPEN;
  }

  public subscribeToTask(taskId: string): void {
    if (this.isConnected()) {
      this.send({
        taskId,
        timestamp: new Date().toISOString(),
        type: 'task_status',
      });
    }
  }

  public unsubscribeFromTask(taskId: string): void {
    if (this.isConnected()) {
      this.send({
        data: { action: 'unsubscribe' },
        taskId,
        timestamp: new Date().toISOString(),
        type: 'task_status',
      });
    }
  }

  public on(eventType: string, handler: TaskWebSocketEventHandler): void {
    if (!this.handlers.has(eventType)) {
      this.handlers.set(eventType, new Set());
    }
    this.handlers.get(eventType)!.add(handler);
  }

  public off(eventType: string, handler: TaskWebSocketEventHandler): void {
    const handlers = this.handlers.get(eventType);
    if (handlers) {
      handlers.delete(handler);
      if (handlers.size === 0) {
        this.handlers.delete(eventType);
      }
    }
  }

  private send(message: Partial<TaskWebSocketMessage>): void {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(message));
    }
  }

  private handleMessage(message: TaskWebSocketMessage): void {
    this.emit(message.type, message);

    if (message.taskId) {
      this.emit(`${message.type}:${message.taskId}`, message);
    }
  }

  private emit(eventType: string, message: TaskWebSocketMessage): void {
    const handlers = this.handlers.get(eventType);
    if (handlers) {
      handlers.forEach((handler) => handler(message));
    }
  }

  private scheduleReconnect(taskId?: string): void {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
    }

    this.reconnectAttempts++;
    console.log(
      `Attempting to reconnect (${this.reconnectAttempts}/${this.options.maxReconnectAttempts})...`
    );

    this.reconnectTimer = setTimeout(() => {
      this.connect(taskId).catch(() => {
        // Reconnection failed, will try again if under limit
      });
    }, this.options.reconnectInterval);
  }

  private clearReconnectTimer(): void {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }

  private startHeartbeat(): void {
    this.stopHeartbeat();

    this.heartbeatTimer = setInterval(() => {
      if (this.isConnected()) {
        this.send({
          data: { ping: true },
          timestamp: new Date().toISOString(),
          type: 'system_status',
        });
      }
    }, this.options.heartbeatInterval);
  }

  private stopHeartbeat(): void {
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
  }
}

// Multiple instances for different task types
const taskWebSocketInstances: Map<string, TaskWebSocketService> = new Map();

export function getTaskWebSocketService(options?: TaskWebSocketOptions): TaskWebSocketService {
  // Require taskType to be specified
  if (!options?.taskType) {
    throw new Error('Task type must be specified for WebSocket connection');
  }
  
  const instanceKey = options.taskType;

  if (!taskWebSocketInstances.has(instanceKey)) {
    taskWebSocketInstances.set(instanceKey, new TaskWebSocketService(options));
  }

  return taskWebSocketInstances.get(instanceKey)!;
}

// Helper function to check if WebSocket should be started
export function shouldStartWebSocket(taskStatus: TaskStatus): boolean {
  return taskStatus === 'running';
}

// Cleanup function for a specific task type or all instances
export function cleanupTaskWebSocket(taskType?: 'train_detection' | 'traffic_statistics'): void {
  if (taskType) {
    const instance = taskWebSocketInstances.get(taskType);
    if (instance) {
      instance.disconnect();
      taskWebSocketInstances.delete(taskType);
    }
  } else {
    // Cleanup all instances
    taskWebSocketInstances.forEach((instance) => {
      instance.disconnect();
    });
    taskWebSocketInstances.clear();
  }
}
