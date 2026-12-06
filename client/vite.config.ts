import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// The browser only ever talks to the Vite origin (5173); API, auth and
// uploads are proxied to Express so the session cookie stays first-party
// and the Gamma redirect URI can be http://localhost:5173/auth/callback.
const api = 'http://localhost:8000';

export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    port: 5173,
    proxy: { '/api': api, '/auth': api, '/uploads': api },
  },
});
