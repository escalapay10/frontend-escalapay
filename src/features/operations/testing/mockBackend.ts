import type { AxiosAdapter } from 'axios';
import { apiClient } from '../../../lib/apiClient';

/** Lo que el front le mandó al backend en el último pedido. */
export interface SeenRequest {
  method?: string;
  url?: string;
  auth?: unknown;
  body?: unknown;
}

const originalAdapter = apiClient.defaults.adapter;

/**
 * Reemplaza la red por una respuesta fija del "backend" (solo para tests de la capa api).
 * Llamar a restoreBackend() en afterEach.
 */
export function backendResponds(
  status: number,
  data: unknown,
  seen?: (request: SeenRequest) => void,
): void {
  const adapter: AxiosAdapter = (config) => {
    seen?.({
      method: config.method,
      url: config.url,
      auth: config.headers.Authorization,
      body: typeof config.data === 'string' ? JSON.parse(config.data) : config.data,
    });
    const response = { status, statusText: '', data, headers: {}, config };
    if (status >= 400) {
      return Promise.reject(
        Object.assign(new Error(String(status)), { isAxiosError: true, config, response }),
      );
    }
    return Promise.resolve(response);
  };
  apiClient.defaults.adapter = adapter;
}

/** Simula que no llega ninguna respuesta (red caída). */
export function backendUnreachable(): void {
  apiClient.defaults.adapter = (config) =>
    Promise.reject(Object.assign(new Error('Network Error'), { isAxiosError: true, config }));
}

export function restoreBackend(): void {
  apiClient.defaults.adapter = originalAdapter;
}
