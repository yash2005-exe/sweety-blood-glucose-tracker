import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

export default defineConfig(({ mode }) => {
  // Shared variables live in the repo-root .env
  const env = loadEnv(mode, path.resolve(__dirname, '..'), '');
  const target = env.VITE_DEV_API_TARGET || 'http://localhost:4000';

  return {
    envDir: path.resolve(__dirname, '..'),
    plugins: [react()],
    build: {
      rollupOptions: {
        output: {
          manualChunks: {
            react: ['react', 'react-dom', 'react-router-dom'],
            charts: ['recharts'],
          },
        },
      },
    },
    server: { port: 5173, proxy: { '/api': { target, changeOrigin: true } } },
    preview: { port: 5173, proxy: { '/api': { target, changeOrigin: true } } },
    test: {
      environment: 'jsdom',
      globals: true,
      setupFiles: ['./tests/setup.js'],
      include: ['tests/**/*.test.{js,jsx}'],
      css: false,
    },
  };
});
