import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const pkg = JSON.parse(readFileSync(resolve(__dirname, 'package.json'), 'utf-8'));

export default defineConfig({
  plugins: [react(), tailwindcss()],
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
    __BUILD_DATE__: JSON.stringify(new Date().toISOString().split('T')[0]),
  },
  server: {
    host: '0.0.0.0',
    port: 5187,
    strictPort: true,
    allowedHosts: ['.liamshomelab.com', 'localhost'],
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:3006',
        changeOrigin: true,
      },
      '/ws': {
        target: 'ws://127.0.0.1:3006',
        ws: true,
      },
    },
  },
  preview: {
    host: '0.0.0.0',
    port: 5187,
    strictPort: true,
  },
});
