import type { AxiosAdapter, InternalAxiosRequestConfig } from 'axios';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { apiClient, setToken, setUnauthorizedHandler } from '../../lib/apiClient';
import { RATE_HISTORY_ERROR_MESSAGES, getRateHistory } from './ratesHistory.api';

const originalAdapter = apiClient.defaults.adapter;
const RANGE = { startDate: '2026-12-01', endDate: '2026-12-07' };

/** Respuesta real del back (probada en el navegador el 07/12), recortada a 2 puntos. */
const backendResponse = {
  from: 'USD',
  to: 'EUR',
  startDate: '2026-12-01',
  endDate: '2026-12-07',
  provider: 'frankfurter',
  points: [
    { date: '2026-12-01', rate: 0.91694 },
    { date: '2026-12-07', rate: 0.92307 },
  ],
  summary: {
    initialRate: 0.91694,
    finalRate: 0.92307,
    minRate: 0.91694,
    maxRate: 0.92423,
    variationPercentage: 0.67,
  },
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

describe('getRateHistory (backend real)', () => {
  beforeEach(() => {
    window.localStorage.clear();
    setUnauthorizedHandler(() => undefined);
  });
  afterEach(() => {
    apiClient.defaults.adapter = originalAdapter;
    setUnauthorizedHandler(null);
  });

  it('pide GET /rates/history con par, fechas y token, y devuelve la respuesta tal cual', async () => {
    setToken('JWT');
    let seen: InternalAxiosRequestConfig | undefined;
    backendResponds(200, backendResponse, (config) => {
      seen = config;
    });

    await expect(getRateHistory('USD', 'EUR', RANGE)).resolves.toEqual(backendResponse);
    expect(seen?.url).toBe('/rates/history');
    expect(seen?.params).toEqual({
      from: 'USD',
      to: 'EUR',
      startDate: '2026-12-01',
      endDate: '2026-12-07',
    });
    expect(seen?.headers.Authorization).toBe('Bearer JWT');
  });

  it('sin datos: devuelve points vacío y summary null sin fallar', async () => {
    backendResponds(200, { ...backendResponse, points: [], summary: null });
    const history = await getRateHistory('USD', 'EUR', RANGE);
    expect(history.points).toEqual([]);
    expect(history.summary).toBeNull();
  });

  it('503 FX_HISTORY_UNAVAILABLE se traduce al mensaje del historial', async () => {
    backendResponds(503, { message: 'Proveedor caído', code: 'FX_HISTORY_UNAVAILABLE' });
    await expect(getRateHistory('USD', 'EUR', RANGE)).rejects.toMatchObject({
      code: 'FX_HISTORY_UNAVAILABLE',
      message: RATE_HISTORY_ERROR_MESSAGES.FX_HISTORY_UNAVAILABLE,
    });
  });

  it('400 VALIDATION_ERROR no muestra el texto del backend', async () => {
    backendResponds(400, { message: 'fechas inválidas', code: 'VALIDATION_ERROR' });
    await expect(getRateHistory('USD', 'EUR', RANGE)).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: RATE_HISTORY_ERROR_MESSAGES.VALIDATION_ERROR,
    });
  });

  it('otro error del servidor se muestra como problema de conexión', async () => {
    backendResponds(500, { message: 'Internal error' });
    await expect(getRateHistory('USD', 'EUR', RANGE)).rejects.toMatchObject({
      code: 'NETWORK_ERROR',
    });
  });
});
