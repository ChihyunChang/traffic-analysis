import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  let apiCount = 0;

  return {
    build: {
      rollupOptions: {
        external: [],
      },
    },
    optimizeDeps: {
      exclude: ['@ffmpeg/ffmpeg', '@ffmpeg/util'],
      force: true,
      include: [
        '@mantine/core',
        '@mantine/hooks',
        '@mantine/form',
        '@mantine/notifications',
        '@mantine/modals',
        '@mantine/dropzone',
      ],
    },
    plugins: [react()],
    resolve: {
      alias: {
        '@': '/src',
      },
    },
    server: {
      headers: {
        // Only set COOP/COEP headers in production or when using HTTPS
        ...(env.USE_HTTPS === 'true' || process.env.NODE_ENV === 'production'
          ? {
              'Cross-Origin-Embedder-Policy': 'require-corp',
              'Cross-Origin-Opener-Policy': 'same-origin',
            }
          : {}),
      },
      host: '0.0.0.0',
      proxy: {
        '/api/v1': {
          changeOrigin: true,
          rewrite: (path) => {
            const rewritten = path.replace('/api/v1', '');
            console.log(
              `[${apiCount++}] Proxy: ${path} -> ${env.BACKEND_BASE_URL}/winedge-v/api/v1${rewritten}`
            );
            return rewritten;
          },
          secure: false,
          target: env.BACKEND_BASE_URL + '/winedge-v/api/v1',
        },
      },
    },
  };
});
