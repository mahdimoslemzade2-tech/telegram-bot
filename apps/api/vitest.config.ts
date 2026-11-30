import { defineConfig } from 'vitest/config';
import path from 'node:path';
import swc from 'unplugin-swc';

export default defineConfig({
  plugins: [swc.vite()],
  resolve: {
    alias: {
      '@g95/config': path.resolve(__dirname, '../../packages/config/src'),
      '@g95/security': path.resolve(__dirname, '../../packages/security/src'),
      '@g95/shared': path.resolve(__dirname, '../../packages/shared/src'),
      '@g95/types': path.resolve(__dirname, '../../packages/types/src'),
      '@g95/validation': path.resolve(__dirname, '../../packages/validation/src'),
    },
  },
  test: {
    globals: true,
    include: ['src/**/*.spec.ts'],
    testTimeout: 15000,
    setupFiles: [path.resolve(__dirname, 'test-setup.ts')],
  },
});
