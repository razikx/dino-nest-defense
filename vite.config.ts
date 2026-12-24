import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// Inject the boot guard as a classic script so it still runs if the app module fails to load or parse.
const bootGuard = {
  name: 'inject-boot-guard',
  transformIndexHtml: {
    order: 'post' as const,
    handler: () => [
      { tag: 'script', attrs: { src: './boot-guard.js' }, injectTo: 'body-prepend' as const },
    ],
  },
};

export default defineConfig({
  base: '/dino-nest-defense/',
  plugins: [react(), bootGuard],
  build: {
    target: ['es2019', 'safari13'],
    // Keep the React vendor chunk separate so app code stays under the 500 kB chunk warning.
    rollupOptions: { output: { manualChunks: { react: ['react', 'react-dom'] } } },
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
});
