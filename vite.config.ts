import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react-swc';

export default defineConfig({
  base: '/origin-beyond-reality/',
  plugins: [react()],
  optimizeDeps: {
    disabled: true,
  },
  build: {
    target: 'es2020',
    minify: 'terser',
    rollupOptions: {
      external: [],
    },
  },
  server: {
    port: 3000,
    host: true,
  },
});