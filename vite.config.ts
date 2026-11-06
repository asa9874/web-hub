import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  server: { port: 5173, strictPort: true },
  build: {
    target: 'es2022',
    rollupOptions: {
      output: {
        manualChunks: id => id.includes('node_modules/phaser') ? 'phaser' : undefined,
      },
    },
  },
});
