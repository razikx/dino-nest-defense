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
    // Split vendor and pure Canvas 2D renderer modules into acyclic same-origin chunks well under 500 kB.
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/react') || id.includes('node_modules/react-dom')) {
            return 'react';
          }
          if (
            id.includes('/src/game/renderer.ts') ||
            id.includes('/src/game/drawCharacters.ts') ||
            id.includes('/src/game/packRush/packRushRenderer.ts')
          ) {
            return 'renderers';
          }
          return undefined;
        },
      },
    },
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
});
