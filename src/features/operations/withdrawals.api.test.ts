import { AxiosError } from 'axios';
import type { AxiosAdapter } from 'axios';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { apiClient, setToken, setUnauthorizedHandler } from '../../lib/apiClient';
import type { Withdrawal } from '../../types';
import { isOutcomeUnknown, OperationError, toOperationError } from './operationError';
import { createWithdrawal } from './withdrawals.api';

const originalAdapter = apiClient.defaults.adapter;

/** Respuesta REAL de POST /api/withdrawals (ejemplo del contrato del backend). */
const backendResponse: Withdrawal = {
  transactionId: '550e8400-e29b-41d4-a716-446655440001',
  type: 'WITHDRAWAL',
  currency: 'USD',
  amount: '100.00',
  feeAmount: '0.00',
  totalDebited: '100.00',
  status: 'COMPLETED',
  createdAt: '2026-11-26T16:30:00.000Z',
};

const request = {
  currency: 'USD' as const,
  amount: '100.00',
  idempotencyKey: '550e8400-e29b-41d4-a716-446655440000',
};

interface Seen {
  method?: string;
  url?: string;
  auth?: unknown;
  body?: unknown;
}

function backendResponds(status: number, data: unknown, seen?: (request: Seen) => void) {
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

describe('createWithdrawal (backend real)', () => {
  beforeEach(() => {
    window.localStorage.clear();
    setUnauthorizedHandler(() => undefined);
  });
  afterEach(() => {
    apiClient.defaults.adapter = originalAdapter;
    setUnauthorizedHandler(null);
  });

  it('hace POST /withdrawals con el token y el body del contrato, y devuelve la respuesta tal cual', async () => {
    setToken('JWT');
    let seen: Seen = {};
    backendResponds(201, backendResponse, (s) => (seen = s));

    await expect(createWithdrawal(request)).resolves.toEqual(backendResponse);
    expect(seen).toEqual({
      method: 'post',
      url: '/withdrawals',
      auth: 'Bearer JWT',
      body: request,
    });
  });

  it('un 200 (misma clave y mismos datos) también es éxito: devuelve la operación original', async () => {
    backendResponds(200, backendResponse);
    await expect(createWithdrawal(request)).resolves.toEqual(backendResponse);
  });

  it.each([
    [400, 'VALIDATION_ERROR'],
    [400, 'WITHDRAWAL_BELOW_MINIMUM'],
    [409, 'INSUFFICIENT_FUNDS'],
    [409, 'IDEMPOTENCY_CONFLICT'],
  ])('un %i con code %s se informa con ese code y un mensaje en español', async (status, code) => {
    backendResponds(status, { message: 'texto del backend', code });
    await expect(createWithdrawal(request)).rejects.toMatchObject({ code });
    await expect(createWithdrawal(request)).rejects.not.toMatchObject({
      message: 'texto del backend',
    });
  });

  it('un 401 es UNAUTHORIZED (el interceptor cierra la sesión)', async () => {
    backendResponds(401, { message: 'Token inválido' });
    await expect(createWithdrawal(request)).rejects.toMatchObject({ code: 'UNAUTHORIZED' });
  });

  it('un 500 es NETWORK_ERROR: no sabemos si la operación se hizo', async () => {
    backendResponds(500, { message: 'Error interno' });
    const error = await createWithdrawal(request).catch((e: unknown) => e);
    expect(error).toMatchObject({ code: 'NETWORK_ERROR' });
    expect(isOutcomeUnknown(error)).toBe(true);
  });

  it('un code que el front no conoce es UNKNOWN (respuesta definitiva)', async () => {
    backendResponds(400, { message: 'algo nuevo', code: 'CODIGO_NUEVO' });
    const error = await createWithdrawal(request).catch((e: unknown) => e);
    expect(error).toMatchObject({ code: 'UNKNOWN' });
    expect(isOutcomeUnknown(error)).toBe(false);
  });
});

describe('toOperationError', () => {
  it('sin respuesta (red caída) es NETWORK_ERROR', () => {
    const error = toOperationError(new AxiosError('Network Error', 'ERR_NETWORK'));
    expect(error).toBeInstanceOf(OperationError);
    expect(error).toMatchObject({ code: 'NETWORK_ERROR' });
  });

  it('una falla que no es de axios es UNKNOWN', () => {
    expect(toOperationError(new Error('boom'))).toMatchObject({ code: 'UNKNOWN' });
  });
});
