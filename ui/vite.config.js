import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base: '/estool/',
  build: {
    outDir: 'dist/estool',
    emptyOutDir: true,
  },
  define: {
    'MONACO_EDITOR_BASE_URL': JSON.stringify('/estool/monaco-editor/vs'),
  },
  plugins: [react()],
  server: {
    port: 3000,
    proxy: {
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true,
      },
    },
  },
})