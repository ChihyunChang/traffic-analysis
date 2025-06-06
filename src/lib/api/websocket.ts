/**
 * Utility functions for WebSocket connections
 */

/**
 * Generate WebSocket URL for task streaming
 * @param taskId - The task ID
 * @returns The full WebSocket URL for streaming
 */
export function getTaskWebSocketUrl(taskId: string): string {
  const wsBaseUrl = import.meta.env.VITE_WS_BASE_URL || 'ws://localhost:8000';
  
  // Remove any trailing slashes
  const baseUrl = wsBaseUrl.replace(/\/$/, '');
  
  // Construct the WebSocket URL following the expected pattern
  return `${baseUrl}/winedge-v/api/v1/tasks/${taskId}/stream`;
}

/**
 * Check if WebSocket streaming is available
 * @returns true if WebSocket URL is configured
 */
export function isWebSocketAvailable(): boolean {
  return !!import.meta.env.VITE_WS_BASE_URL;
}