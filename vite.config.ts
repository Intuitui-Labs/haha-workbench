import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { hahaRepoApiPlugin } from './src/server/repoApiPlugin.js';

export default defineConfig({
  plugins: [react(), hahaRepoApiPlugin()],
  build: {
    outDir: 'dist-web',
    emptyOutDir: true,
  },
  server: {
    port: 4320,
  },
  preview: {
    port: 4320,
  },
});
