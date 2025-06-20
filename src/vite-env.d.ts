/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL: string;
  readonly VITE_BACKEND_URL: string;
  readonly VITE_USE_MOCK_API: string;
  readonly VITE_USE_HTTPS: string;
  readonly VITE_WS_BASE_IP: string;
  readonly VITE_WS_TRAIN_DETECTION_URL?: string;
  readonly VITE_WS_TRAFFIC_STATISTICS_URL?: string;
  readonly VITE_WS_PATH?: string;
  readonly VITE_WS_MAX_RECONNECT_ATTEMPTS?: string;
  readonly VITE_WS_RECONNECT_INTERVAL?: string;
  readonly VITE_MAX_DETECTIONS_PER_TASK?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
