/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Tauri loads the built app from dist/ (or this dev server). On a phone the dev server must
// be reachable over the network: tauri sets TAURI_DEV_HOST for that.
const host = process.env.TAURI_DEV_HOST;

export default defineConfig({
  plugins: [react()],
  clearScreen: false,
  server: {
    port: 5173,
    strictPort: true,
    host: host || false,
    ...(host ? { hmr: { protocol: 'ws', host, port: 5174 } } : {}),
  },
  build: { chunkSizeWarningLimit: 2048 },
  test: {
    // Pure tests (.ts) run in Node. Hook and component tests (.tsx) get a DOM from happy-dom.
    projects: [
      { extends: true, test: { name: 'unit', include: ['test/**/*.test.ts', 'src/**/*.test.ts', 'lib/**/*.test.ts'] } },
      {
        extends: true,
        test: { name: 'dom', include: ['test/**/*.test.tsx', 'src/**/*.test.tsx'], environment: 'happy-dom' },
      },
    ],
  },
});
