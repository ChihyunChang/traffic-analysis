import type { TaskStatus } from '@/types/task';

export interface SystemReadinessCheck {
  isReady: boolean;
  reason?: string;
  checks: {
    taskStatus: boolean;
    networkConnection: boolean;
    webSocketSupport: boolean;
  };
}

/**
 * Checks if the system is ready to start WebSocket connections for a task
 * This acts as the "checkSystemReadiness" function that determines when
 * WebSocket should be initiated based on task status and system conditions
 */
export async function checkSystemReadiness(
  taskId: string | undefined,
  taskStatus: TaskStatus | undefined
): Promise<SystemReadinessCheck> {
  const checks = {
    networkConnection: false,
    taskStatus: false,
    webSocketSupport: false,
  };
  
  let reason: string | undefined;

  // Check 1: Task status must be "running" and taskId must be provided
  if (taskStatus === 'running' && taskId) {
    checks.taskStatus = true;
  } else if (!taskId) {
    reason = 'No task ID provided';
  } else {
    reason = taskStatus 
      ? `Task status is "${taskStatus}", WebSocket only starts when status is "running"`
      : 'No task status provided';
  }

  // Check 2: Network connection availability
  checks.networkConnection = navigator.onLine;
  if (!checks.networkConnection) {
    reason = 'No network connection available';
  }

  // Check 3: WebSocket support in browser
  checks.webSocketSupport = typeof WebSocket !== 'undefined';
  if (!checks.webSocketSupport) {
    reason = 'WebSocket not supported in this browser';
  }

  // Optional: Additional system checks could be added here
  // - Server health check
  // - Authentication status
  // - Resource availability
  
  const isReady = Object.values(checks).every(Boolean);

  return {
    checks,
    isReady,
    reason: isReady ? undefined : reason,
  };
}

/**
 * Simplified check for WebSocket readiness based on task status
 * This is the main function called when task status changes to "running"
 */
export function shouldStartWebSocketForTask(
  taskId: string | undefined,
  taskStatus: TaskStatus | undefined
): boolean {
  // Core condition: WebSocket starts when task status is "running" and taskId exists
  return !!(taskId && taskStatus === 'running');
}

/**
 * Utility to log system readiness information
 */
export function logSystemReadiness(readiness: SystemReadinessCheck, taskId?: string): void {
  const prefix = taskId ? `[Task ${taskId}]` : '[System]';
  
  if (readiness.isReady) {
    console.log(`${prefix} System ready for WebSocket connection`, readiness.checks);
  } else {
    console.warn(`${prefix} System not ready for WebSocket:`, readiness.reason, readiness.checks);
  }
}

/**
 * Helper to check if WebSocket should reconnect after connection loss
 */
export function shouldReconnectWebSocket(
  taskStatus: TaskStatus | undefined,
  wasConnected: boolean
): boolean {
  // Reconnect if task is still running and we were previously connected
  return !!(taskStatus === 'running' && wasConnected);
}

/**
 * Enhanced readiness check with retry logic for network issues
 */
export async function checkSystemReadinessWithRetry(
  taskId: string | undefined,
  taskStatus: TaskStatus | undefined,
  maxRetries: number = 3,
  retryDelay: number = 1000
): Promise<SystemReadinessCheck> {
  let lastResult: SystemReadinessCheck;
  
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    lastResult = await checkSystemReadiness(taskId, taskStatus);
    
    if (lastResult.isReady) {
      return lastResult;
    }
    
    // If the issue is just network connection and we have retries left
    if (!lastResult.checks.networkConnection && attempt < maxRetries) {
      console.log(`Retry ${attempt}/${maxRetries} for system readiness check in ${retryDelay}ms`);
      await new Promise(resolve => setTimeout(resolve, retryDelay));
      continue;
    }
    
    // For other issues (task status, WebSocket support), don't retry
    break;
  }
  
  return lastResult!;
}