import process from 'node:process';

import { defineConfig } from '@vben/vite-config';

import { loadEnv } from 'vite';
export default defineConfig(async (config) => {
  const env = loadEnv(config?.mode || 'development', process.cwd(), 'VITE_');
  return {
    application: {},
    vite: {
      server: {
        proxy: {
          '/api': {
            changeOrigin: true,
            rewrite: (path) => path.replace(/^\/api/, ''),
            // 本地代理目标地址写在 .env.development 的 VITE_PROXY_TARGET 中
            target: env.VITE_PROXY_TARGET,
            ws: true,
          },
        },
      },
    },
  };
});
