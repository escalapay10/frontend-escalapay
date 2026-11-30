import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AxiosAdapter, InternalAxiosRequestConfig } from 'axios';
import { apiClient, getToken, setToken, setUnauthorizedHandler } from './apiClient';

const originalAdapter = apiClient.defaults.adapter;

/** Adapter falso: responde con el status indicado y deja ver la config recibida. */
function fakeAdapter(status: number, seen?: (config: InternalAxiosRequestConfig) => void) {
  const adapter: AxiosAdapter = (config) => {
    seen?.(config);
    const response = { status, statusText: '', data: {}, headers: {}, config };
    if (status >= 400) {
      return Promise.reject(
        Object.assign(new Error(String(status)), { isAxiosError: true, config, response }),
      );
    }
    return Promise.resolve(response);
  };
  apiClient.defaults.adapter = adapter;
}

describe('apiClient', () => {
  beforeEach(() => window.localStorage.clear());
  afterEach(() => {
    apiClient.defaults.adapter = originalAdapter;
    setUnauthorizedHandler(null);
  });

  it('adjunta el header Authorization: Bearer cuando hay sesión', async () => {
    setToken('mi-token');
    let header: unknown;
    fakeAdapter(200, (config) => {
      header = config.headers.Authorization;
    });

    await apiClient.get('/auth/me');
    expect(header).toBe('Bearer mi-token');
  });

  it('un 401 en un endpoint protegido limpia el token y avisa al handler (sin recargar)', async () => {
    setToken('vencido');
    const handler = vi.fn();
    setUnauthorizedHandler(handler);
    fakeAdapter(401);

    await expect(apiClient.get('/wallet/balances')).rejects.toBeTruthy();
    expect(getToken()).toBeNull();
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it('un 401 en /auth/login (credenciales incorrectas) NO cierra ninguna sesión', async () => {
    setToken('otro-token');
    const handler = vi.fn();
    setUnauthorizedHandler(handler);
    fakeAdapter(401);

    await expect(apiClient.post('/auth/login', {})).rejects.toBeTruthy();
    expect(handler).not.toHaveBeenCalled();
    expect(getToken()).toBe('otro-token');
  });
});
