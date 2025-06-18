import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState } from 'react';

import { 
  checkSystemReadiness, 
  logSystemReadiness,
  shouldStartWebSocketForTask
} from '@/lib/websocket/system-readiness';
import type { 
  TaskWebSocketEventHandler,
  TaskWebSocketMessage
} from '@/lib/websocket/task-websocket-service';
import { 
  getTaskWebSocketService, 
  shouldStartWebSocket 
} from '@/lib/websocket/task-websocket-service';
import type { TaskStatus } from '@/types/task';

export interface UseTaskWebSocketOptions {
  taskId?: string;
  taskType?: 'train_detection' | 'traffic_statistics';
  enabled?: boolean;
  onStatusChange?: (status: TaskStatus, taskId: string) => void;
  onProgress?: (progress: number, taskId: string) => void;
  onError?: (error: string, taskId: string) => void;
  onCompleted?: (taskId: string) => void;
}

export interface UseTaskWebSocketReturn {
  isConnected: boolean;
  isConnecting: boolean;
  connect: (taskId?: string) => Promise<void>;
  disconnect: () => void;
  subscribeToTask: (taskId: string) => void;
  unsubscribeFromTask: (taskId: string) => void;
  lastMessage: TaskWebSocketMessage | null;
}

export function useTaskWebSocket(options: UseTaskWebSocketOptions = {}): UseTaskWebSocketReturn {
  const {
    taskId,
    taskType,
    enabled = true,
    onStatusChange,
    onProgress,
    onError,
    onCompleted
  } = options;

  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [lastMessage, setLastMessage] = useState<TaskWebSocketMessage | null>(null);
  
  const queryClient = useQueryClient();
  const wsServiceRef = useRef<ReturnType<typeof getTaskWebSocketService> | null>(null);
  const handlersRef = useRef<Array<{ eventType: string; handler: TaskWebSocketEventHandler }>>([]);
  
  // Create or update service when taskType changes
  useEffect(() => {
    if (taskType) {
      try {
        wsServiceRef.current = getTaskWebSocketService({ taskType });
      } catch (error) {
        console.error('Failed to create WebSocket service:', error);
      }
    }
  }, [taskType]);

  // Handle system status updates
  const handleSystemStatus = useCallback((message: TaskWebSocketMessage) => {
    setLastMessage(message);
    if (message.data && typeof message.data.connected === 'boolean') {
      setIsConnected(message.data.connected);
    }
  }, []);

  // Handle task status updates
  const handleTaskStatus = useCallback((message: TaskWebSocketMessage) => {
    setLastMessage(message);
    
    if (message.taskId && message.status) {
      // Invalidate and update React Query cache
      queryClient.invalidateQueries({ queryKey: ['task', message.taskId] });
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      
      // Call the callback
      onStatusChange?.(message.status, message.taskId);
    }
  }, [queryClient, onStatusChange]);

  // Handle task progress updates
  const handleTaskProgress = useCallback((message: TaskWebSocketMessage) => {
    setLastMessage(message);
    
    if (message.taskId && message.progress !== undefined) {
      // Update React Query cache for efficient progress updates
      queryClient.setQueryData(['task', message.taskId], (oldData: unknown) => {
        if (oldData) {
          return {
            ...oldData,
            progress: message.progress
          };
        }
        return oldData;
      });
      
      // Call the callback
      onProgress?.(message.progress, message.taskId);
    }
  }, [queryClient, onProgress]);

  // Handle task errors
  const handleTaskError = useCallback((message: TaskWebSocketMessage) => {
    setLastMessage(message);
    
    if (message.taskId && message.error) {
      // Invalidate queries to refresh error state
      queryClient.invalidateQueries({ queryKey: ['task', message.taskId] });
      
      // Call the callback
      onError?.(message.error, message.taskId);
    }
  }, [queryClient, onError]);

  // Handle task completion
  const handleTaskCompleted = useCallback((message: TaskWebSocketMessage) => {
    setLastMessage(message);
    
    if (message.taskId) {
      // Invalidate queries to refresh final state
      queryClient.invalidateQueries({ queryKey: ['task', message.taskId] });
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      
      // Call the callback
      onCompleted?.(message.taskId);
    }
  }, [queryClient, onCompleted]);

  // Connect function
  const connect = useCallback(async (connectTaskId?: string) => {
    if (!enabled || !wsServiceRef.current) return;
    
    const targetTaskId = connectTaskId || taskId;
    
    try {
      setIsConnecting(true);
      await wsServiceRef.current.connect(targetTaskId);
      
      if (targetTaskId) {
        wsServiceRef.current.subscribeToTask(targetTaskId);
      }
    } catch (error) {
      console.error('Failed to connect WebSocket:', error);
    } finally {
      setIsConnecting(false);
    }
  }, [enabled, taskId]);

  // Disconnect function
  const disconnect = useCallback(() => {
    if (wsServiceRef.current) {
      wsServiceRef.current.disconnect();
    }
    setIsConnected(false);
    setIsConnecting(false);
  }, []);

  // Subscribe to task
  const subscribeToTask = useCallback((subscribeTaskId: string) => {
    if (wsServiceRef.current) {
      wsServiceRef.current.subscribeToTask(subscribeTaskId);
    }
  }, []);

  // Unsubscribe from task
  const unsubscribeFromTask = useCallback((unsubscribeTaskId: string) => {
    if (wsServiceRef.current) {
      wsServiceRef.current.unsubscribeFromTask(unsubscribeTaskId);
    }
  }, []);

  // Setup event handlers
  useEffect(() => {
    const ws = wsServiceRef.current;
    if (!ws) return; // Don't set up handlers if no service
    
    // Clear existing handlers
    handlersRef.current.forEach(({ eventType, handler }) => {
      ws.off(eventType, handler);
    });
    handlersRef.current = [];

    // Register new handlers
    const handlers = [
      { eventType: 'system_status', handler: handleSystemStatus },
      { eventType: 'task_status', handler: handleTaskStatus },
      { eventType: 'task_progress', handler: handleTaskProgress },
      { eventType: 'task_error', handler: handleTaskError },
      { eventType: 'task_completed', handler: handleTaskCompleted },
    ];

    handlers.forEach(({ eventType, handler }) => {
      ws.on(eventType, handler);
      handlersRef.current.push({ eventType, handler });
    });

    // Cleanup on unmount
    return () => {
      handlersRef.current.forEach(({ eventType, handler }) => {
        if (ws) {
          ws.off(eventType, handler);
        }
      });
      handlersRef.current = [];
    };
  }, [handleSystemStatus, handleTaskStatus, handleTaskProgress, handleTaskError, handleTaskCompleted]);

  // Auto-connect when enabled and taskId is available
  useEffect(() => {
    if (!enabled || !taskId) return;

    // Only connect if not already connected or connecting
    if (!isConnected && !isConnecting) {
      connect(taskId);
    }

    return () => {
      if (taskId) {
        unsubscribeFromTask(taskId);
      }
    };
    // Remove isConnecting from dependencies to prevent reconnection loops
  }, [enabled, taskId, isConnected, connect, unsubscribeFromTask]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      disconnect();
    };
  }, [disconnect]);

  return {
    connect,
    disconnect,
    isConnected,
    isConnecting,
    lastMessage,
    subscribeToTask,
    unsubscribeFromTask,
  };
}

// Hook specifically for starting WebSocket when task status becomes "running"
export function useTaskWebSocketOnRunning(
  taskId: string | undefined, 
  taskStatus: TaskStatus | undefined,
  taskType?: 'train_detection' | 'traffic_statistics'
) {
  const [shouldConnect, setShouldConnect] = useState(false);
  const [systemReady, setSystemReady] = useState(false);
  const prevStatusRef = useRef<TaskStatus | undefined>(undefined);

  const webSocket = useTaskWebSocket({
    enabled: shouldConnect && systemReady && !!taskType,
    onCompleted: () => {
      console.log(`Task ${taskId} (${taskType}) completed`);
      setShouldConnect(false);
    },
    onError: (error) => {
      console.error(`Task ${taskId} (${taskType}) error:`, error);
    },
    onProgress: (progress) => {
      console.log(`Task ${taskId} (${taskType}) progress: ${progress}%`);
    },
    onStatusChange: (status) => {
      console.log(`Task ${taskId} (${taskType}) status changed to: ${status}`);
      
      // Disconnect if task is no longer running
      if (!shouldStartWebSocket(status)) {
        setShouldConnect(false);
      }
    },
    taskId,
    taskType
  });

  // Effect to check system readiness and start WebSocket when status becomes "running"
  useEffect(() => {
    if (!taskStatus || !taskType) return;

    const currentStatus = taskStatus;
    
    // Check if we should start WebSocket based on task status change
    if (shouldStartWebSocketForTask(taskId, currentStatus) && !shouldConnect) {
      console.log(`Task ${taskId} (${taskType}) status changed to running - checking system readiness`);
      
      // Perform system readiness check
      checkSystemReadiness(taskId, currentStatus).then((readiness) => {
        logSystemReadiness(readiness, taskId);
        
        if (readiness.isReady) {
          console.log(`Starting WebSocket for task ${taskId} (${taskType}) - system ready`);
          setSystemReady(true);
          setShouldConnect(true);
        } else {
          console.warn(`Cannot start WebSocket for task ${taskId} (${taskType}): ${readiness.reason}`);
          setSystemReady(false);
        }
      });
    }
    
    // Stop WebSocket when task is no longer running
    if (!shouldStartWebSocketForTask(taskId, currentStatus) && shouldConnect) {
      console.log(`Stopping WebSocket for task ${taskId} - status changed from running`);
      setShouldConnect(false);
      setSystemReady(false);
    }

    prevStatusRef.current = currentStatus;
  }, [taskId, taskStatus, taskType, shouldConnect]);

  return {
    ...webSocket,
    shouldConnect,
    systemReady,
  };
}