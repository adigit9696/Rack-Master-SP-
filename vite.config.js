import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    target: ['es2020', 'chrome90'],
    cssTarget: 'chrome90',
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-react': ['react', 'react-dom', 'motion', '@phosphor-icons/react'],
          'vendor-xlsx': ['xlsx'],
          'vendor-pdfjs': ['pdfjs-dist/legacy/build/pdf.mjs'],
        },
      },
    },
  },
  server: {
    port: 5173,
    host: true,
  },
});
