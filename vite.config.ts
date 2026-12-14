/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // Opcional: con VITE_API_URL=/api las llamadas al backend las reenvía el servidor de
    // Vite (de servidor a servidor), así el navegador no aplica CORS en desarrollo.
    proxy: {
      '/api': {
        target: 'https://back-escalapay-production.up.railway.app',
        changeOrigin: true,
        secure: true,
      },
    },
  },
  test: {
    // Vitest (FE-1): los tests van junto al archivo (ej. Button.test.tsx)
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    css: false,
    // Los tests prueban la capa api contra fetch simulado: con mocks prendidos fallarían.
    // Se fuerza "false" acá para que el resultado no dependa del .env de cada uno.
    env: { VITE_USE_MOCKS: 'false' },
  },
});
