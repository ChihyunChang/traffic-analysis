/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly API_BASE_URL: string;
  readonly BACKEND_URL: string;
  readonly USE_HTTPS: string;
  readonly WS_BASE_IP: string;
  readonly WS_PATH?: string;
  readonly WS_MAX_RECONNECT_ATTEMPTS?: string;
  readonly WS_RECONNECT_INTERVAL?: string;
  readonly MAX_DETECTIONS_PER_TASK?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
