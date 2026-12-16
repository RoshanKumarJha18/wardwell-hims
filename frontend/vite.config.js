import { defineConfig, loadEnv } from 'vite';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig(({ mode }) => {
  const backendDir = fileURLToPath(new URL('../backend/', import.meta.url));
  const { PORT = '4000' } = loadEnv(mode, backendDir, 'PORT');
  return {
    plugins: [react(), tailwindcss()],
    server: { host: '127.0.0.1', port: 5173, proxy: { '/api': 'http://127.0.0.1:' + PORT } },
  };
});
