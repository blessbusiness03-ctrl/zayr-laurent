import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Development mein /api wali saari requests backend (port 5000) par chali jaati hain.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:5000',
      '/uploads': 'http://localhost:5000',
    },
  },
});
