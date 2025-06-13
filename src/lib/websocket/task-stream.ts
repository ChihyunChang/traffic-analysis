import { useCallback, useEffect, useRef, useState } from 'react';

import type { TaskWebSocketEvent } from '@/types/task-websocket';

interface UseTaskStreamOptions {
  url?: string;
  taskId?: string;
  autoConnect?: boolean;
  onMessage?: (data: TaskWebSocketEvent | Blob) => void;
  onError?: (error: Event) => void;
  onClose?: (event: CloseEvent) => void;
  onOpen?: () => void;
}

export function useTaskStream({
  url,
  taskId,
  autoConnect = true,
  onMessage,
  onError,
  onClose,
  onOpen
}: UseTaskStreamOptions) {
  const [isStreaming, setIsStreaming] = useState(false);
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const socketRef = useRef<WebSocket | null>(null);

  const closeSocket = () => {
    if (socketRef.current) {
      socketRef.current.close();
      socketRef.current = null;
    }
  };

  const startStreaming = useCallback(() => {
    if (!url || socketRef.current) return;

    const socket = new WebSocket(url);
    socketRef.current = socket;

    socket.onopen = () => {
      setIsStreaming(true);
      onOpen?.();
      
      // Send initial handshake/command
      const data = {
        command: 'start_stream',
        task_id: taskId,
        type: 'subscribe'
      };
      socket.send(JSON.stringify(data));
    };

    socket.onmessage = (event) => {
      if (event.data instanceof Blob) {
        // Handle binary frame data (video frames)
        const blob = event.data;
        const objectUrl = URL.createObjectURL(blob);
        
        // Clean up previous blob URL
        if (blobUrl) {
          URL.revokeObjectURL(blobUrl);
        }
        
        setBlobUrl(objectUrl);
        onMessage?.(blob);
      } else {
        // Handle JSON messages
        try {
          const response = JSON.parse(event.data);
          onMessage?.(response);
          
          // Handle error responses
          if (response.code === 500 || response.type === 'error') {
            setIsStreaming(false);
          }
        } catch {
          // Error parsing JSON
        }
      }
    };

    socket.onerror = (error) => {
      onError?.(error);
      closeSocket();
      setIsStreaming(false);
    };

    socket.onclose = (event) => {
      onClose?.(event);
      closeSocket();
      setIsStreaming(false);
    };
  }, [url, taskId, onMessage, onError, onClose, onOpen, blobUrl]);

  const stopStreaming = useCallback(() => {
    if (blobUrl) {
      URL.revokeObjectURL(blobUrl);
      setBlobUrl(null);
    }

    if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
      // Send stop command before closing
      socketRef.current.send(JSON.stringify({
        command: 'stop_stream',
        task_id: taskId
      }));
    }

    closeSocket();
    setIsStreaming(false);
  }, [blobUrl, taskId]);

  // Auto-connect on mount if enabled
  useEffect(() => {
    if (autoConnect && url) {
      startStreaming();
    }

    return () => {
      stopStreaming();
    };
  }, [autoConnect, url, startStreaming, stopStreaming]);

  return {
    blobUrl,
    isStreaming,
    startStreaming,
    stopStreaming
  };
}

// Mock WebSocket implementation for development
export class MockWebSocket {
  private static FRAME_INTERVAL = 200; // milliseconds between frame updates
  private interval: number | null = null;
  private frameCount = 0;
  private taskId: string;
  private listeners: Record<string, Array<(event: Event | MessageEvent | CloseEvent) => void>> = {
    close: [],
    error: [],
    message: [],
    open: []
  };
  
  url: string;

  constructor(url: string) {
    this.url = url;
    this.taskId = url.split('/').pop() || '';
    
    // Simulate connection delay
    setTimeout(() => {
      this.dispatchEvent('open', new Event('open'));
      this.startStreaming();
    }, 500);
  }

  addEventListener(type: string, callback: (event: Event | MessageEvent | CloseEvent) => void) {
    if (this.listeners[type]) {
      this.listeners[type].push(callback);
    }
  }

  removeEventListener(type: string, callback: (event: Event | MessageEvent | CloseEvent) => void) {
    if (this.listeners[type]) {
      this.listeners[type] = this.listeners[type].filter(cb => cb !== callback);
    }
  }

  dispatchEvent(type: string, event: Event | MessageEvent | CloseEvent) {
    if (this.listeners[type]) {
      this.listeners[type].forEach(callback => callback(event));
    }
  }

  set onopen(callback: (event: Event) => void) {
    this.listeners.open = [callback as (event: Event | MessageEvent | CloseEvent) => void];
  }

  set onmessage(callback: (event: MessageEvent) => void) {
    this.listeners.message = [callback as (event: Event | MessageEvent | CloseEvent) => void];
  }

  set onerror(callback: (event: Event) => void) {
    this.listeners.error = [callback as (event: Event | MessageEvent | CloseEvent) => void];
  }

  set onclose(callback: (event: CloseEvent) => void) {
    this.listeners.close = [callback as (event: Event | MessageEvent | CloseEvent) => void];
  }

  send(data: string | ArrayBufferLike | Blob | ArrayBufferView): void {
    // Mock send - you can add logic to simulate responses here
    // The data parameter is required for WebSocket interface compatibility
    void data; // Explicitly indicate the parameter is intentionally unused
  }

  close() {
    if (this.interval) {
      window.clearInterval(this.interval);
      this.interval = null;
    }
    
    this.dispatchEvent('close', new CloseEvent('close', { code: 1000, reason: 'Normal closure', wasClean: true }));
  }

  private startStreaming() {
    // Simulate streaming updates
    this.interval = window.setInterval(() => {
      this.frameCount++;
      
      // Status update (lower frequency)
      if (this.frameCount % 5 === 0) {
        const progress = Math.min(100, Math.floor(this.frameCount / 3));
        const status = progress >= 100 ? 'completed' : 'running';
        
        const statusUpdate = {
          metrics: {
            detectionRate: 0.92 + (Math.random() * 0.06),
            objectsCounted: this.frameCount * 5,
            processingFps: 24 + (Math.random() * 3 - 1.5),
            totalObjects: {
              bus: Math.floor(this.frameCount * 0.2),
              car: Math.floor(this.frameCount * 3.5),
              motorcycle: Math.floor(this.frameCount * 1.2),
              truck: Math.floor(this.frameCount * 0.8)
            }
          },
          progress,
          status,
          taskId: this.taskId,
          type: 'status'
        };
        
        this.dispatchEvent('message', new MessageEvent('message', { data: JSON.stringify(statusUpdate) }));
      }
      
      // Frame update (for binary stream this would be the video frame)
      // For the sake of mock implementation, we'll just send a placeholder
      this.dispatchEvent('message', new MessageEvent('message', {
        data: JSON.stringify({
          frameId: this.frameCount,
          timestamp: Date.now(),
          type: 'frame'
        })
      }));
      
      // Auto-complete after 100 frames
      if (this.frameCount >= 300) {
        window.clearInterval(this.interval as number);
        this.interval = null;
        
        // Send completion message
        this.dispatchEvent('message', new MessageEvent('message', {
          data: JSON.stringify({
            endTime: new Date().toISOString(),
            progress: 100,
            status: 'completed',
            taskId: this.taskId,
            type: 'status'
          })
        }));
        
        // Close connection
        setTimeout(() => {
          this.close();
        }, 1000);
      }
    }, MockWebSocket.FRAME_INTERVAL);
  }
}

// Hook to use the mock WebSocket for development
export function useMockTaskStream({
  url,
  autoConnect = true,
  onMessage,
  onError,
  onClose
}: UseTaskStreamOptions) {
  const [socket, setSocket] = useState<MockWebSocket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [lastMessage, setLastMessage] = useState<TaskWebSocketEvent | string | null>(null);
  const [error, setError] = useState<Event | null>(null);

  const connect = useCallback(() => {
    if (!url) return;
    
    const ws = new MockWebSocket(url);
    
    ws.onopen = () => {
      setIsConnected(true);
      setError(null);
    };
    
    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        setLastMessage(data);
        onMessage?.(data);
      } catch {
        setLastMessage(event.data);
        onMessage?.(event.data);
      }
    };
    
    ws.onerror = (e) => {
      setError(e);
      onError?.(e);
    };
    
    ws.onclose = (event) => {
      setIsConnected(false);
      onClose?.(event);
    };
    
    setSocket(ws);
    
    return () => {
      ws.close();
      setSocket(null);
      setIsConnected(false);
    };
  }, [url, onMessage, onError, onClose]);

  const disconnect = useCallback(() => {
    if (socket) {
      socket.close();
      setSocket(null);
      setIsConnected(false);
    }
  }, [socket]);

  const send = useCallback((data: string | ArrayBufferLike | Blob | ArrayBufferView) => {
    if (socket && isConnected) {
      socket.send(data);
    }
  }, [socket, isConnected]);

  useEffect(() => {
    if (autoConnect) {
      const cleanup = connect();
      return cleanup;
    }
  }, [autoConnect, connect]);

  useEffect(() => {
    if (socket && url && socket.url !== url) {
      disconnect();
      connect();
    }
  }, [url, socket, disconnect, connect]);

  return {
    connect,
    disconnect,
    error,
    isConnected,
    lastMessage,
    send
  };
}