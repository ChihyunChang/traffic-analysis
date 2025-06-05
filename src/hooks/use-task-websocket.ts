import { notifications } from "@mantine/notifications";
import { useCallback, useEffect, useState } from "react";

import { useTaskStream } from "@/lib/websocket/task-stream";
import type {
  TaskLog,
  TaskProgress,
  TaskStreamFrame,
  TaskWebSocketConfig,
  TaskWebSocketEvent,
  WebSocketState,
} from "@/types/task-websocket";

interface UseTaskWebSocketReturn {
  state: WebSocketState;
  progress: TaskProgress | null;
  logs: TaskLog[];
  latestFrame: TaskStreamFrame | null;
  blobUrl: string | null;
  isStreaming: boolean;
  connect: () => void;
  disconnect: () => void;
  clearLogs: () => void;
}

export function useTaskWebSocket(config: TaskWebSocketConfig): UseTaskWebSocketReturn {
  const [state, setState] = useState<WebSocketState>("disconnected");
  const [progress, setProgress] = useState<TaskProgress | null>(null);
  const [logs, setLogs] = useState<TaskLog[]>([]);
  const [latestFrame, setLatestFrame] = useState<TaskStreamFrame | null>(null);

  const handleMessage = useCallback((data: TaskWebSocketEvent | Blob) => {
    if (data instanceof Blob) {
      // Binary frame data is handled by the blobUrl in useTaskStream
      // We can optionally process it here if needed
      return;
    }

    // Handle JSON messages
    switch (data.type) {
      case "connected":
        setState("connected");
        notifications.show({
          color: "green",
          message: "Real-time updates enabled",
          title: "Connected",
        });
        break;
        
      case "successfully":
        setState("connected");
        if (data.code === 200) {
          notifications.show({
            color: "green",
            message: data.message || "Real-time updates enabled",
            title: "Connected",
          });
        }
        break;

      case "progress":
        setProgress(data.data);
        break;

      case "log":
        setLogs(prev => [data.data, ...prev].slice(0, 100)); // Keep last 100 logs
        break;

      case "frame":
        setLatestFrame(data.data);
        break;

      case "error":
        setState("error");
        notifications.show({
          color: "red",
          message: data.error || data.message,
          title: "WebSocket Error",
        });
        break;

      case "complete":
        setState("disconnected");
        break;

      case "status":
        // Handle status updates
        if (data.message) {
          console.log("Status:", data.message);
        }
        break;
    }
  }, []);

  // Use the winedge-v style websocket hook
  const {
    isStreaming,
    blobUrl,
    startStreaming,
    stopStreaming
  } = useTaskStream({
    autoConnect: false,
    onClose: () => {
      setState("disconnected");
    },
    onError: (error) => {
      setState("error");
      console.error("WebSocket error:", error);
    },
    onMessage: handleMessage,
    onOpen: () => {
      setState("connected");
    },
    taskId: config.taskId,
    url: config.url
  });

  const connect = useCallback(() => {
    startStreaming();
  }, [startStreaming]);

  const disconnect = useCallback(() => {
    stopStreaming();
    setProgress(null);
    setLogs([]);
    setLatestFrame(null);
  }, [stopStreaming]);

  const clearLogs = useCallback(() => {
    setLogs([]);
  }, []);

  // Auto-connect when config changes
  useEffect(() => {
    if (config.taskId && config.url) {
      connect();
    }

    return () => {
      disconnect();
    };
  }, [config.taskId, config.url]); // Don't include connect/disconnect to avoid loops

  return {
    blobUrl,
    clearLogs,
    connect,
    disconnect,
    isStreaming,
    latestFrame,
    logs,
    progress,
    state,
  };
}