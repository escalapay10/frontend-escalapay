import type { AxiosAdapter, InternalAxiosRequestConfig } from 'axios';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { apiClient, setToken, setUnauthorizedHandler } from '../../lib/apiClient';
import { RATE_ERROR_MESSAGES } from './rateError';
import { getRate } from './rates.api';

const originalAdapter = apiClient.defaults.adapter;

/** Respuesta de GET /api/rates según el contrato confirmado por el backend. */
const backendResponse = {
  from: 'USD',
  to: 'ARS',
  rate: 1050.25,
  provider: 'frankfurter',
  respondedAt: '2026-11-26T16:30:00.000Z',
};

function backendResponds(
  status: number,
  data: unknown,
  seen?: (config: InternalAxiosRequestConfig) => void,
) {
  const adapter: AxiosAdapter = (config) => {
    seen?.(config);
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

describe('getRate (backend real)', () => {
  beforeEach(() => {
    window.localStorage.clear();
    // evita la redirección de respaldo (window.location) cuando no hay AuthProvider montado
    setUnauthorizedHandler(() => undefined);
  });
  afterEach(() => {
    apiClient.defaults.adapter = originalAdapter;
    setUnauthorizedHandler(null);
  });

  it('pide GET /rates con el par en la query y el token, y devuelve la tasa tal cual', async () => {
    setToken('JWT');
    let seen: InternalAxiosRequestConfig | undefined;
    backendResponds(200, backendResponse, (config) => {
      seen = config;
    });

    await expect(getRate('USD', 'ARS')).resolves.toEqual(backendResponse);
    expect(seen?.url).toBe('/rates');
    expect(seen?.params).toEqual({ from: 'USD', to: 'ARS' });
    expect(seen?.headers.Authorization).toBe('Bearer JWT');
  });

  it('503 FX_PROVIDERS_UNAVAILABLE se traduce al mensaje de proveedores caídos', async () => {
    backendResponds(503, { message: 'Proveedores caídos', code: 'FX_PROVIDERS_UNAVAILABLE' });
    await expect(getRate('USD', 'ARS')).rejects.toMatchObject({
      code: 'FX_PROVIDERS_UNAVAILABLE',
      message: RATE_ERROR_MESSAGES.FX_PROVIDERS_UNAVAILABLE,
    });
  });

  it('otro error del servidor se muestra como problema de conexión', async () => {
    backendResponds(500, { message: 'Internal error' });
    await expect(getRate('USD', 'ARS')).rejects.toMatchObject({ code: 'NETWORK_ERROR' });
  });

  it('400 VALIDATION_ERROR (par inválido) no muestra el texto del backend', async () => {
    backendResponds(400, { message: 'from inválido', code: 'VALIDATION_ERROR' });
    await expect(getRate('USD', 'ARS')).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: RATE_ERROR_MESSAGES.VALIDATION_ERROR,
    });
  });
});
