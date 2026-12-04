import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    rollupOptions: {
      input: { game: 'index.html', climb: 'climb.html', soundboard: 'soundboard.html', swordSaint: 'sword-saint.html' },
    },
  },
});
