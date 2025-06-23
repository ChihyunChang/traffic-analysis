import { notifications } from '@mantine/notifications';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import type { ConnectionContext } from '@/services/websocket/connectionStateMachine';
import {
  ConnectionEvent,
  ConnectionState,
  ConnectionStateMachine,
} from '@/services/websocket/connectionStateMachine';
import { WebSocketProtocol } from '@/services/websocket/protocol';
import type { DetectionData } from '@/types/detection';

interface UseWebSocketOptions {
  url: string | null;
  enabled?: boolean;
  onDetectionData?: (data: DetectionData) => void;
  onFrameData?: (imageUrl: string) => void;
  onError?: (error: Error) => void;
  reconnectionAttempts?: number;
  reconnectionDelay?: number;
  // reconnectionDelayMax?: number; // Currently unused, kept for future use
  blobCleanupDelay?: number;
  validateMessages?: boolean;
}

interface UseWebSocketReturn {
  isConnected: boolean;
  isConnecting: boolean;
  isReconnecting: boolean;
  error: Error | null;
  reconnectAttempts: number;
  state: ConnectionState;
  connect: () => void;
  disconnect: () => void;
  stats: {
    framesReceived: number;
    activeBlobUrls: number;
  };
}

export const useWebSocketImproved = ({
  url,
  enabled = true,
  onDetectionData,
  onFrameData,
  onError,
  reconnectionAttempts = 5,
  reconnectionDelay = 1000,
  // reconnectionDelayMax = 30000, // Currently unused
  blobCleanupDelay = 1000,
  validateMessages = true,
}: UseWebSocketOptions): UseWebSocketReturn => {
  const { t } = useTranslation(['components']);

  // State
  const [state, setState] = useState<ConnectionState>(ConnectionState.IDLE);
  const [error, setError] = useState<Error | null>(null);
  const [reconnectAttempts, setReconnectAttempts] = useState(0);
  const [stats, setStats] = useState({ activeBlobUrls: 0, framesReceived: 0 });

  // Refs
  const socketRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const stateMachineRef = useRef<ConnectionStateMachine | null>(null);
  const protocolRef = useRef<WebSocketProtocol | null>(null);
  const mountedRef = useRef(true);

  // Initialize state machine with proper config
  useEffect(() => {
    const initialContext: Partial<ConnectionContext> = {
      maxRetries: reconnectionAttempts,
      retryDelay: reconnectionDelay,
    };

    stateMachineRef.current = new ConnectionStateMachine(initialContext);

    // Subscribe to state changes
    const unsubscribe = stateMachineRef.current.subscribe((newState, context) => {
      if (!mountedRef.current) return;

      setState(newState);
      setError(context.error);
      setReconnectAttempts(context.retryCount);
    });

    return () => {
      unsubscribe();
    };
  }, [reconnectionAttempts, reconnectionDelay]); // Include deps since they're used

  // Initialize protocol
  useEffect(() => {
    protocolRef.current = new WebSocketProtocol(
      {
        onDetectionData,
        onError: (error) => {
          setError(error);
          onError?.(error);
        },
        onFrameData,
      },
      {
        blobCleanupDelay,
        validateMessages,
      }
    );

    return () => {
      protocolRef.current?.cleanup();
    };
  }, []); // Only initialize once

  // Update protocol handlers using refs to avoid recreating
  useEffect(() => {
    if (protocolRef.current) {
      // Update handlers without recreating the protocol
      // Since handlers is now public, we can access it directly
      protocolRef.current.handlers = {
        onDetectionData,
        onError: (error: Error) => {
          setError(error);
          onError?.(error);
        },
        onFrameData,
      };
    }
  }, [onDetectionData, onFrameData, onError]);

  // Update stats only when connected and throttled
  useEffect(() => {
    if (state !== ConnectionState.CONNECTED) {
      return;
    }

    const interval = setInterval(() => {
      if (protocolRef.current && mountedRef.current) {
        // Use requestAnimationFrame to avoid blocking
        requestAnimationFrame(() => {
          if (mountedRef.current) {
            setStats(protocolRef.current!.getStats());
          }
        });
      }
    }, 2000); // Reduced frequency

    return () => clearInterval(interval);
  }, [state]);

  // WebSocket event handlers
  const handleOpen = useCallback(() => {
    if (!mountedRef.current || !stateMachineRef.current) return;

    stateMachineRef.current.transition(ConnectionEvent.CONNECTION_SUCCESS);
  }, []);

  const handleMessage = useCallback((event: MessageEvent) => {
    if (!mountedRef.current || !protocolRef.current) return;

    // Handle message asynchronously to avoid blocking
    Promise.resolve().then(() => {
      if (mountedRef.current && protocolRef.current) {
        protocolRef.current.handleMessage(event).catch((error) => {
          console.error('Error handling message:', error);
        });
      }
    });
  }, []);

  const handleError = useCallback((event: Event) => {
    if (!mountedRef.current || !stateMachineRef.current) return;

    console.error('WebSocket error:', event);
    const error = new Error('WebSocket connection failed');

    stateMachineRef.current.transition(ConnectionEvent.CONNECTION_ERROR, { error });
  }, []);

  const handleClose = useCallback(
    (event: CloseEvent) => {
      if (!mountedRef.current || !stateMachineRef.current) return;

      socketRef.current = null;
      const context = stateMachineRef.current.getContext();

      // Handle different close scenarios
      if (context.isIntentionalClose || event.code === 1000 || event.code === 1001) {
        stateMachineRef.current.transition(ConnectionEvent.CLOSE);
        return;
      }

      // Check if should retry
      if (stateMachineRef.current.shouldRetry()) {
        stateMachineRef.current.transition(ConnectionEvent.CLOSE);

        // Show reconnection notification
        notifications.show({
          color: 'orange',
          message: t('components:detection.reconnecting', {
            current: context.retryCount + 1,
            max: context.maxRetries,
          }),
          title: t('components:detection.webSocketDisconnected'),
        });

        // Schedule reconnection
        const delay = stateMachineRef.current.getRetryDelay();
        reconnectTimeoutRef.current = setTimeout(() => {
          if (mountedRef.current && enabled) {
            connect();
          }
        }, delay);
      } else {
        // Max retries reached
        stateMachineRef.current.transition(ConnectionEvent.MAX_RETRIES_REACHED);

        notifications.show({
          color: 'red',
          message: t('components:detection.maxReconnectReached'),
          title: t('components:detection.connectionFailed'),
        });
      }
    },
    [enabled, t]
  );

  // Connect function
  const connect = useCallback(() => {
    if (!url || !enabled || !mountedRef.current || !stateMachineRef.current) return;

    // Check if can transition to connecting
    if (!stateMachineRef.current.canTransition(ConnectionEvent.CONNECT)) {
      console.warn('Cannot connect in current state:', stateMachineRef.current.getState());
      return;
    }

    // Validate URL
    if (!url.startsWith('ws://') && !url.startsWith('wss://')) {
      const error = new Error('Invalid WebSocket URL format');
      stateMachineRef.current.updateContext({ error });
      return;
    }

    try {
      // Transition to connecting
      stateMachineRef.current.transition(ConnectionEvent.CONNECT, { url });

      // Create WebSocket
      const socket = new WebSocket(url);
      socket.binaryType = 'arraybuffer';
      socketRef.current = socket;

      // Attach event handlers
      socket.addEventListener('open', handleOpen);
      socket.addEventListener('message', handleMessage);
      socket.addEventListener('error', handleError);
      socket.addEventListener('close', handleClose);
    } catch (error) {
      const err = error instanceof Error ? error : new Error('Failed to create WebSocket');
      stateMachineRef.current.transition(ConnectionEvent.CONNECTION_ERROR, { error: err });
    }
  }, [url, enabled, handleOpen, handleMessage, handleError, handleClose]);

  // Disconnect function
  const disconnect = useCallback(() => {
    if (!stateMachineRef.current) return;

    // Clear any pending reconnection
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }

    // Transition to disconnecting if possible
    if (stateMachineRef.current.canTransition(ConnectionEvent.DISCONNECT)) {
      stateMachineRef.current.transition(ConnectionEvent.DISCONNECT);
    }

    // Close WebSocket if exists
    if (socketRef.current) {
      const socket = socketRef.current;

      // Remove event listeners
      socket.removeEventListener('open', handleOpen);
      socket.removeEventListener('message', handleMessage);
      socket.removeEventListener('error', handleError);
      socket.removeEventListener('close', handleClose);

      // Close connection
      if (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING) {
        socket.close(1000, 'User requested disconnect');
      }

      socketRef.current = null;
    }

    // Cleanup protocol
    protocolRef.current?.cleanup();
  }, [handleOpen, handleMessage, handleError, handleClose]);

  // Manage connection based on enabled state
  useEffect(() => {
    if (!url) return;

    if (enabled) {
      // Should be connected
      if (
        state === ConnectionState.IDLE ||
        state === ConnectionState.DISCONNECTED ||
        state === ConnectionState.ERROR
      ) {
        // Add initial delay for container readiness
        const timer = setTimeout(
          () => {
            if (mountedRef.current && enabled) {
              connect();
            }
          },
          state === ConnectionState.IDLE ? 3000 : 1000
        );

        return () => clearTimeout(timer);
      }
    } else {
      // Should be disconnected
      if (
        state === ConnectionState.CONNECTED ||
        state === ConnectionState.CONNECTING ||
        state === ConnectionState.RECONNECTING
      ) {
        disconnect();
      }
    }
  }, [enabled, url, state]); // Removed connect/disconnect from deps

  // Cleanup on unmount only
  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
      // Only disconnect on actual unmount
      if (socketRef.current) {
        const socket = socketRef.current;
        socket.removeEventListener('open', handleOpen);
        socket.removeEventListener('message', handleMessage);
        socket.removeEventListener('error', handleError);
        socket.removeEventListener('close', handleClose);

        if (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING) {
          socket.close(1000, 'Component unmounting');
        }
      }
      protocolRef.current?.cleanup();
    };
  }, []); // Empty deps - only run on mount/unmount

  return {
    connect,
    disconnect,
    error,
    isConnected: state === ConnectionState.CONNECTED,
    isConnecting: state === ConnectionState.CONNECTING,
    isReconnecting: state === ConnectionState.RECONNECTING,
    reconnectAttempts,
    state,
    stats,
  };
};
