import { AxiosError } from 'axios';
import type { AxiosAdapter, AxiosResponse } from 'axios';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { apiClient, setToken, setUnauthorizedHandler } from '../../lib/apiClient';
import { mockGetBalances } from './mocks/wallet.mock';
import { getBalances, toWalletError } from './wallet.api';

const originalAdapter = apiClient.defaults.adapter;

/** Respuesta REAL de GET /api/wallet/balances (ejemplo confirmado por el backend). */
const backendResponse = {
  walletId: 'uuid',
  balances: [
    { code: 'ARS', name: 'Peso argentino', symbol: '$', amount: '0.00' },
    { code: 'EUR', name: 'Euro', symbol: '€', amount: '0.00' },
    { code: 'USD', name: 'Dólar estadounidense', symbol: '$', amount: '0.00' },
  ],
};

function backendResponds(
  status: number,
  data: unknown,
  seen?: (url?: string, auth?: unknown) => void,
) {
  const adapter: AxiosAdapter = (config) => {
    seen?.(config.url, config.headers.Authorization);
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

describe('getBalances (backend real)', () => {
  beforeEach(() => {
    window.localStorage.clear();
    // evita la redirección de respaldo (window.location) cuando no hay AuthProvider montado
    setUnauthorizedHandler(() => undefined);
  });
  afterEach(() => {
    apiClient.defaults.adapter = originalAdapter;
    setUnauthorizedHandler(null);
  });

  it('pide GET /wallet/balances con el token en Authorization y devuelve la respuesta tal cual', async () => {
    setToken('JWT');
    let url: string | undefined;
    let auth: unknown;
    backendResponds(200, backendResponse, (u, a) => {
      url = u;
      auth = a;
    });

    await expect(getBalances()).resolves.toEqual(backendResponse);
    expect(url).toBe('/wallet/balances');
    expect(auth).toBe('Bearer JWT');
  });

  it('un error 500 se informa como NETWORK_ERROR con mensaje en español', async () => {
    backendResponds(500, { message: 'Error interno' });
    await expect(getBalances()).rejects.toMatchObject({
      code: 'NETWORK_ERROR',
      message: expect.stringContaining('No pudimos cargar tus saldos'),
    });
  });

  it('un 401 se informa como UNAUTHORIZED (el interceptor cierra la sesión)', async () => {
    backendResponds(401, { message: 'Token inválido' });
    await expect(getBalances()).rejects.toMatchObject({ code: 'UNAUTHORIZED' });
  });
});

describe('toWalletError', () => {
  it('sin respuesta (red caída o CORS) es NETWORK_ERROR', () => {
    const error = toWalletError(new AxiosError('Network Error', 'ERR_NETWORK'));
    expect(error).toMatchObject({ code: 'NETWORK_ERROR' });
  });

  it('un error desconocido es UNKNOWN', () => {
    expect(toWalletError(new Error('boom'))).toMatchObject({ code: 'UNKNOWN' });
    const teapot = new AxiosError('x', 'ERR', undefined, undefined, {
      status: 418,
    } as AxiosResponse);
    expect(toWalletError(teapot)).toMatchObject({ code: 'UNKNOWN' });
  });
});

describe('mock de la billetera', () => {
  it('el usuario demo tiene USD 1000.00 y EUR y ARS en cero', async () => {
    const { balances } = await mockGetBalances('mock-token-mock-user-1');
    const amounts = Object.fromEntries(balances.map((balance) => [balance.code, balance.amount]));
    expect(amounts).toEqual({ USD: '1000.00', EUR: '0.00', ARS: '0.00' });
  });

  it('una cuenta nueva arranca con todo en cero', async () => {
    const { balances } = await mockGetBalances('mock-token-mock-user-2');
    expect(balances.every((balance) => balance.amount === '0.00')).toBe(true);
  });

  it('sin token rechaza con UNAUTHORIZED', async () => {
    await expect(mockGetBalances(null)).rejects.toMatchObject({ code: 'UNAUTHORIZED' });
  });
});
