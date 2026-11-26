import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Development mein /api wali saari requests local backend (port 5000) par jaati hain.
// Live (Vercel) par VITE_API_URL environment variable se Render ka address aata hai.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:5000',
    },
  },
});
