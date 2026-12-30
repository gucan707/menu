import { defineConfig } from 'vite'
export default defineConfig({
  esbuild: { jsx: 'automatic' },
  // Let a menu-only release reuse the cached React runtime.
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          react: ['react', 'react-dom/client', 'react/jsx-runtime'],
        },
      },
    },
  },
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      '/api': 'http://127.0.0.1:8787',
      '/pictures': 'http://127.0.0.1:8787',
    },
  },
})
