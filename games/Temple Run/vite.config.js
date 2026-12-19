import { defineConfig } from 'vite';
import path from 'path';

export default defineConfig({
  base: '/games/temple_run/',
  server: {
    port: 3000,
    open: false,
    host: '0.0.0.0'
  },
  preview: {
    port: 3000,
    host: '0.0.0.0'
  },
  build: {
    target: 'esnext',
    sourcemap: false,
    outDir: path.resolve(import.meta.dirname, '../../public/games/temple_run'),
    emptyOutDir: true
  }
});
