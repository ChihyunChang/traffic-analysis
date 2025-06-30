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
  onSynchronizedData: (imageUrl: string, data: DetectionData, frameIndex: number) => void;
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
  onSynchronizedData,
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
  const currentUrlRef = useRef<string | null>(null);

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
        onError: (error) => {
          setError(error);
          onError?.(error);
        },
        onSynchronizedData: (url, data, index) => {
          onSynchronizedData(url, data, index);
        },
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
        onError: (error: Error) => {
          setError(error);
          onError?.(error);
        },
        onSynchronizedData: (url, data, index) => {
          onSynchronizedData(url, data, index);
        },
      };
    }
  }, [onSynchronizedData, onError]);

  // Update stats only when connected and throttled
  useEffect(() => {
    if (state !== ConnectionState.CONNECTED) {
      return;
    }

    const updateStats = () => {
      if (protocolRef.current && mountedRef.current) {
        // Use requestAnimationFrame to avoid blocking
        requestAnimationFrame(() => {
          if (mountedRef.current) {
            const protocolStats = protocolRef.current!.getStats();
            setStats({
              activeBlobUrls: protocolStats.activeBlobUrls,
              framesReceived: protocolStats.frameCount
            });
          }
        });
      }
    };

    const interval = setInterval(updateStats, 2000); // Reduced frequency
    return () => clearInterval(interval);
  }, [state]);

  // WebSocket event handlers
  const handleOpen = useCallback(() => {
    if (!mountedRef.current || !stateMachineRef.current) return;

    stateMachineRef.current.transition(ConnectionEvent.CONNECTION_SUCCESS);
  }, []);

  const handleMessage = useCallback((event: MessageEvent) => {
    if (!mountedRef.current || !protocolRef.current) return;

    // Process message immediately instead of async to ensure order
    if (mountedRef.current && protocolRef.current) {
      protocolRef.current.handleMessage(event)
        .catch((error) => {
          if (onError) {
            onError(error instanceof Error ? error : new Error('Failed to handle message'));
          }
        });
    }
  }, []);

  const handleError = useCallback(() => {
    if (!mountedRef.current || !stateMachineRef.current) return;

    const error = new Error('WebSocket connection failed');

    stateMachineRef.current.transition(ConnectionEvent.CONNECTION_ERROR, { error });
    
    // Clear socket ref on error
    socketRef.current = null;
  }, []);

  const showReconnectionNotification = useCallback((context: ConnectionContext) => {
    notifications.show({
      color: 'orange',
      message: t('components:detection.reconnecting', {
        current: context.retryCount + 1,
        max: context.maxRetries,
      }),
      title: t('components:detection.webSocketDisconnected'),
    });
  }, [t]);

  const showMaxRetriesNotification = useCallback(() => {
    notifications.show({
      color: 'red',
      message: t('components:detection.maxReconnectReached'),
      title: t('components:detection.connectionFailed'),
    });
  }, [t]);

  const scheduleReconnection = useCallback((delay: number) => {
    reconnectTimeoutRef.current = setTimeout(() => {
      if (mountedRef.current && enabled) {
        connect();
      }
    }, delay);
  }, [enabled]);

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
        
        // Only show notification if this is not the first retry attempt
        // This prevents showing error when the connection succeeds quickly
        if (context.retryCount > 0) {
          showReconnectionNotification(context);
        }
        
        const delay = stateMachineRef.current.getRetryDelay();
        scheduleReconnection(delay);
      } else {
        // Max retries reached
        stateMachineRef.current.transition(ConnectionEvent.MAX_RETRIES_REACHED);
        showMaxRetriesNotification();
      }
    },
    [enabled, t, showReconnectionNotification, showMaxRetriesNotification, scheduleReconnection]
  );

  // Connect function
  const connect = useCallback(() => {
    if (!url || !enabled || !mountedRef.current || !stateMachineRef.current) return;

    // Check if can transition to connecting
    if (!stateMachineRef.current.canTransition(ConnectionEvent.CONNECT)) {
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

  const shouldConnect = (currentState: ConnectionState) => {
    return currentState === ConnectionState.IDLE ||
           currentState === ConnectionState.DISCONNECTED ||
           currentState === ConnectionState.ERROR;
  };

  const shouldDisconnect = (currentState: ConnectionState) => {
    return currentState === ConnectionState.CONNECTED ||
           currentState === ConnectionState.CONNECTING ||
           currentState === ConnectionState.RECONNECTING;
  };

  const scheduleConnection = (delay: number) => {
    return setTimeout(() => {
      if (mountedRef.current && enabled) {
        connect();
      }
    }, delay);
  };

  // Manage connection based on enabled state and URL changes
  useEffect(() => {
    // If URL changed while connected, disconnect first
    if (currentUrlRef.current && currentUrlRef.current !== url && shouldDisconnect(state)) {
      disconnect();
      // Clear any pending reconnection
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
        reconnectTimeoutRef.current = null;
      }
      // Reset state machine for new connection
      stateMachineRef.current?.reset();
    }

    currentUrlRef.current = url;

    if (!url) {
      if (shouldDisconnect(state)) {
        disconnect();
      }
      return;
    }

    if (enabled && shouldConnect(state)) {
      // Add initial delay for container readiness
      // Use shorter delay if URL just changed (task restart scenario)
      const isUrlChange = currentUrlRef.current && currentUrlRef.current !== url;
      const delay = state === ConnectionState.IDLE && !isUrlChange ? 3000 : 500;
      const timer = scheduleConnection(delay);
      return () => clearTimeout(timer);
    } else if (!enabled && shouldDisconnect(state)) {
      disconnect();
    }
  }, [enabled, url, state]); // Removed connect/disconnect from deps

  const cleanupSocket = useCallback(() => {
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
  }, [handleOpen, handleMessage, handleError, handleClose]);

  // Cleanup on unmount only
  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
      cleanupSocket();
      protocolRef.current?.cleanup();
    };
  }, [cleanupSocket]); // Empty deps - only run on mount/unmount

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
