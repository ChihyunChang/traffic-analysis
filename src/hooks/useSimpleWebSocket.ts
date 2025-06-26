import { useCallback, useEffect, useRef, useState } from 'react';

interface SimpleWebSocketOptions {
  url: string;
  onImage?: (imageUrl: string) => void;
  onDetection?: (data: any) => void;
  onError?: (error: Error) => void;
}

export function useSimpleWebSocket({ url, onImage, onDetection, onError }: SimpleWebSocketOptions) {
  const [isConnected, setIsConnected] = useState(false);
  const socketRef = useRef<WebSocket | null>(null);
  const currentImageUrlRef = useRef<string | null>(null);

  const cleanup = useCallback(() => {
    if (currentImageUrlRef.current) {
      URL.revokeObjectURL(currentImageUrlRef.current);
      currentImageUrlRef.current = null;
    }
  }, []);

  const handleMessage = useCallback((event: MessageEvent) => {
    cleanup();

    if (event.data instanceof Blob) {
      // Direct image display
      const imageUrl = URL.createObjectURL(event.data);
      currentImageUrlRef.current = imageUrl;
      onImage?.(imageUrl);
    } else if (typeof event.data === 'string') {
      // JSON detection data
      try {
        const data = JSON.parse(event.data);
        onDetection?.(data);
      } catch (e) {
        console.error('Failed to parse JSON:', e);
      }
    } else if (event.data instanceof ArrayBuffer) {
      // Binary format with header (if needed)
      const view = new DataView(event.data);
      const messageType = view.getUint32(0, false);
      
      if (messageType === 1) {
        // Image data
        const imageData = event.data.slice(8);
        const blob = new Blob([imageData], { type: 'image/jpeg' });
        const imageUrl = URL.createObjectURL(blob);
        currentImageUrlRef.current = imageUrl;
        onImage?.(imageUrl);
      } else if (messageType === 2) {
        // Detection data
        const jsonData = event.data.slice(8);
        const text = new TextDecoder().decode(jsonData);
        try {
          const data = JSON.parse(text);
          onDetection?.(data);
        } catch (e) {
          console.error('Failed to parse detection data:', e);
        }
      }
    }
  }, [cleanup, onImage, onDetection]);

  const connect = useCallback(() => {
    if (socketRef.current?.readyState === WebSocket.OPEN) {
      return;
    }

    try {
      cleanup();
      
      const socket = new WebSocket(url);
      socket.binaryType = 'arraybuffer';
      
      socket.onopen = () => {
        console.log('WebSocket connected');
        setIsConnected(true);
      };

      socket.onmessage = handleMessage;

      socket.onerror = (error) => {
        console.error('WebSocket error:', error);
        onError?.(new Error('WebSocket error'));
      };

      socket.onclose = () => {
        console.log('WebSocket disconnected');
        setIsConnected(false);
        cleanup();
      };

      socketRef.current = socket;
    } catch (error) {
      console.error('Failed to connect:', error);
      onError?.(error as Error);
    }
  }, [url, handleMessage, cleanup, onError]);

  const disconnect = useCallback(() => {
    if (socketRef.current) {
      socketRef.current.close();
      socketRef.current = null;
    }
    cleanup();
    setIsConnected(false);
  }, [cleanup]);

  // Auto-connect on mount
  useEffect(() => {
    connect();
    return disconnect;
  }, [connect, disconnect]);

  return {
    isConnected,
    connect,
    disconnect,
  };
}