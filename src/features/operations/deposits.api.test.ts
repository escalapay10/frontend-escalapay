import type { AxiosAdapter } from 'axios';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { apiClient, setToken, setUnauthorizedHandler } from '../../lib/apiClient';
import type { DepositResponse } from '../../types';
import { createDeposit, toDeposit } from './deposits.api';
import { DEPOSIT_ERROR_MESSAGES } from './operationError';

const originalAdapter = apiClient.defaults.adapter;

/** Respuesta de POST /api/deposits según el contrato que confirmó Mariana (201, depósito nuevo). */
const created: DepositResponse = {
  transaction: {
    id: '550e8400-e29b-41d4-a716-446655440001',
    type: 'DEPOSIT',
    status: 'COMPLETED',
    target_currency: 'USD',
    target_amount: '100.00',
    fee_amount: '0.00',
    created_at: '2026-12-12T16:30:00.000Z',
  },
  balance: '100.00',
  replayed: false,
};

/** 200: reintento con la misma clave. NO trae balance. */
const replayed: DepositResponse = {
  transaction: created.transaction,
  replayed: true,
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

function backendUnreachable() {
  apiClient.defaults.adapter = (config) =>
    Promise.reject(
      Object.assign(new Error('Network Error'), {
        isAxiosError: true,
        config,
        response: undefined,
      }),
    );
}

describe('createDeposit (backend real)', () => {
  beforeEach(() => {
    window.localStorage.clear();
    setUnauthorizedHandler(() => undefined);
  });
  afterEach(() => {
    apiClient.defaults.adapter = originalAdapter;
    setUnauthorizedHandler(null);
  });

  it('hace POST /deposits con el token y el body del contrato', async () => {
    setToken('JWT');
    let seen: Seen = {};
    backendResponds(201, created, (s) => (seen = s));
    await createDeposit(request);
    expect(seen).toEqual({
      method: 'post',
      url: '/deposits',
      auth: 'Bearer JWT',
      body: request,
    });
  });

  it('201: pasa la transacción anidada en snake_case al formato de la UI', async () => {
    backendResponds(201, created);
    await expect(createDeposit(request)).resolves.toEqual({
      transactionId: '550e8400-e29b-41d4-a716-446655440001',
      currency: 'USD',
      amount: '100.00',
      status: 'COMPLETED',
      createdAt: '2026-12-12T16:30:00.000Z',
      replayed: false,
    });
  });

  it('200 con replayed: true (sin balance) también es éxito', async () => {
    backendResponds(200, replayed);
    await expect(createDeposit(request)).resolves.toMatchObject({
      transactionId: created.transaction.id,
      replayed: true,
    });
  });

  it.each([
    [400, 'INVALID_AMOUNT'],
    [400, 'VALIDATION_ERROR'],
    [409, 'IDEMPOTENCY_CONFLICT'],
    [404, 'WALLET_NOT_FOUND'],
    [400, 'BALANCE_NOT_FOUND'],
  ] as const)('%i %s se traduce a su mensaje', async (status, code) => {
    backendResponds(status, { message: 'texto del backend', code });
    await expect(createDeposit(request)).rejects.toMatchObject({
      code,
      message: DEPOSIT_ERROR_MESSAGES[code],
    });
  });

  it.each([
    [400, 'DEPOSIT_BELOW_MINIMUM'],
    [400, 'DEPOSIT_ABOVE_MAXIMUM'],
  ] as const)('%i %s (límites del depósito) se traduce a su mensaje', async (status, code) => {
    backendResponds(status, { message: 'texto del backend', code });
    await expect(createDeposit(request)).rejects.toMatchObject({
      code,
      message: DEPOSIT_ERROR_MESSAGES[code],
    });
  });

  it('un 500 NO es definitivo: no sabemos si se acreditó (NETWORK_ERROR)', async () => {
    backendResponds(500, { code: 'INTERNAL_ERROR' });
    await expect(createDeposit(request)).rejects.toMatchObject({ code: 'NETWORK_ERROR' });
  });

  it('sin respuesta (red caída): NETWORK_ERROR', async () => {
    backendUnreachable();
    await expect(createDeposit(request)).rejects.toMatchObject({ code: 'NETWORK_ERROR' });
  });
});

describe('toDeposit', () => {
  it('si falta algún campo, completa con lo que se pidió en vez de romperse', () => {
    const partial = { replayed: false } as unknown as DepositResponse;
    expect(toDeposit(partial, request)).toMatchObject({
      transactionId: '',
      currency: 'USD',
      amount: '100.00',
      status: 'COMPLETED',
      replayed: false,
    });
  });
});
