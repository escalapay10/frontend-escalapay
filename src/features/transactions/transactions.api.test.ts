import type { AxiosAdapter, InternalAxiosRequestConfig } from 'axios';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { apiClient, setToken, setUnauthorizedHandler } from '../../lib/apiClient';
import { TRANSACTION_ERROR_MESSAGES } from './transactionError';
import { getTransactions } from './transactions.api';

const originalAdapter = apiClient.defaults.adapter;

/** Respuesta de GET /api/transactions según el contrato confirmado por el backend. */
const backendResponse = {
  items: [
    {
      id: 'tx-1',
      type: 'BUY',
      status: 'COMPLETED',
      createdAt: '2026-12-08T15:00:00.000Z',
      sourceCurrency: 'USD',
      sourceAmount: '100.00',
      targetCurrency: 'ARS',
      targetAmount: '126249.75',
      feeAmount: '1.00',
      exchangeRate: 1275.25,
      provider: 'frankfurter',
    },
  ],
  page: 1,
  limit: 10,
  total: 1,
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

describe('getTransactions (backend real)', () => {
  beforeEach(() => {
    window.localStorage.clear();
    // evita la redirección de respaldo (window.location) cuando no hay AuthProvider montado
    setUnauthorizedHandler(() => undefined);
  });
  afterEach(() => {
    apiClient.defaults.adapter = originalAdapter;
    setUnauthorizedHandler(null);
  });

  it('pide GET /transactions con los filtros en la query y el token, y devuelve la respuesta tal cual', async () => {
    setToken('JWT');
    let seen: InternalAxiosRequestConfig | undefined;
    backendResponds(200, backendResponse, (config) => {
      seen = config;
    });

    await expect(
      getTransactions({ type: 'BUY', currency: 'ARS', page: 2, limit: 10 }),
    ).resolves.toEqual(backendResponse);
    expect(seen?.url).toBe('/transactions');
    expect(seen?.params).toEqual({ type: 'BUY', currency: 'ARS', page: 2, limit: 10 });
    expect(seen?.headers.Authorization).toBe('Bearer JWT');
  });

  it('un movimiento con campos null (depósito o retiro) llega sin tocarse', async () => {
    const deposit = {
      ...backendResponse.items[0],
      type: 'DEPOSIT',
      sourceCurrency: null,
      sourceAmount: null,
      exchangeRate: null,
      provider: null,
    };
    backendResponds(200, { ...backendResponse, items: [deposit] });

    const { items } = await getTransactions();
    expect(items[0].sourceAmount).toBeNull();
    expect(items[0].exchangeRate).toBeNull();
  });

  it('400 VALIDATION_ERROR no muestra el texto del backend', async () => {
    backendResponds(400, { message: 'from inválido', code: 'VALIDATION_ERROR' });
    await expect(getTransactions({ from: 'xx' })).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: TRANSACTION_ERROR_MESSAGES.VALIDATION_ERROR,
    });
  });

  it('401 se traduce a UNAUTHORIZED (el cierre de sesión lo hace apiClient)', async () => {
    backendResponds(401, { message: 'Token inválido', code: 'UNAUTHORIZED' });
    await expect(getTransactions()).rejects.toMatchObject({
      code: 'UNAUTHORIZED',
      message: TRANSACTION_ERROR_MESSAGES.UNAUTHORIZED,
    });
  });

  it('un error del servidor se muestra como problema de conexión', async () => {
    backendResponds(500, { message: 'Internal error', code: 'INTERNAL_SERVER_ERROR' });
    await expect(getTransactions()).rejects.toMatchObject({ code: 'NETWORK_ERROR' });
  });

  it('sin respuesta del servidor (red caída) también es un problema de conexión', async () => {
    apiClient.defaults.adapter = (config) =>
      Promise.reject(Object.assign(new Error('Network Error'), { isAxiosError: true, config }));
    await expect(getTransactions()).rejects.toMatchObject({ code: 'NETWORK_ERROR' });
  });
});
