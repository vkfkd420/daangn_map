import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { daangnApiPlugin } from './server/daangnApiPlugin';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');

  return {
    plugins: [react(), daangnApiPlugin(env)],
    server: {
      port: 5173,
      strictPort: true,
    },
  };
});
