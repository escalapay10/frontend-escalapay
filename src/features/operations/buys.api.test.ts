import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { setToken, setUnauthorizedHandler } from '../../lib/apiClient';
import type { Buy, BuyRequest } from '../../types';
import { confirmBuy } from './buys.api';
import { isOutcomeUnknown } from './operationError';
import { backendResponds, backendUnreachable, restoreBackend } from './testing/mockBackend';
import type { SeenRequest } from './testing/mockBackend';

/** Respuesta REAL de POST /api/transactions (ejemplo del contrato de Backend 1). */
const backendBuy: Buy = {
  transactionId: '550e8400-e29b-41d4-a716-446655440009',
  type: 'BUY',
  sourceCurrency: 'USD',
  sourceAmount: '100.00',
  targetCurrency: 'EUR',
  targetAmount: '89.10',
  feeAmount: '1.00',
  exchangeRate: '0.9',
  status: 'COMPLETED',
  createdAt: '2026-12-10T15:35:00.000Z',
};

const request: BuyRequest = {
  quoteId: '550e8400-e29b-41d4-a716-446655440000',
  idempotencyKey: '550e8400-e29b-41d4-a716-446655440001',
};

describe('confirmBuy (backend real)', () => {
  beforeEach(() => {
    window.localStorage.clear();
    setUnauthorizedHandler(() => undefined);
  });
  afterEach(() => {
    restoreBackend();
    setUnauthorizedHandler(null);
  });

  it('hace POST /transactions con el token y { type: "BUY", quoteId, idempotencyKey }', async () => {
    setToken('JWT');
    let seen: SeenRequest = {};
    backendResponds(201, backendBuy, (s) => (seen = s));

    await expect(confirmBuy(request)).resolves.toEqual(backendBuy);
    expect(seen).toEqual({
      method: 'post',
      url: '/transactions',
      auth: 'Bearer JWT',
      // Sin type, el backend real responde 400 VALIDATION_ERROR (prueba contra Railway)
      body: { type: 'BUY', ...request },
    });
  });

  it('un 200 (reintento con la misma clave) también es éxito: la compra original', async () => {
    backendResponds(200, backendBuy);
    await expect(confirmBuy(request)).resolves.toEqual(backendBuy);
  });

  it.each([
    [404, 'QUOTE_NOT_FOUND'],
    [409, 'QUOTE_EXPIRED'],
    [409, 'QUOTE_ALREADY_USED'],
    [409, 'INSUFFICIENT_FUNDS'],
    [409, 'IDEMPOTENCY_CONFLICT'],
    [400, 'VALIDATION_ERROR'],
    [400, 'INVALID_QUOTE_ID'],
    [400, 'BALANCE_NOT_FOUND'],
    [404, 'WALLET_NOT_FOUND'],
  ])('un %i con code %s se informa con ese code', async (status, code) => {
    backendResponds(status, { message: 'texto del backend', code });
    const error = await confirmBuy(request).catch((e: unknown) => e);
    expect(error).toMatchObject({ code });
    expect(isOutcomeUnknown(error)).toBe(false);
  });

  it('un 500 es NETWORK_ERROR: no sabemos si se compró (se reintenta con la misma clave)', async () => {
    backendResponds(500, { message: 'Error interno', code: 'QUOTE_EXPIRED' });
    const error = await confirmBuy(request).catch((e: unknown) => e);
    // Aunque traiga un code, un 5xx en una operación con dinero NO es definitivo
    expect(error).toMatchObject({ code: 'NETWORK_ERROR' });
    expect(isOutcomeUnknown(error)).toBe(true);
  });

  it('sin respuesta también es NETWORK_ERROR', async () => {
    backendUnreachable();
    await expect(confirmBuy(request)).rejects.toMatchObject({ code: 'NETWORK_ERROR' });
  });
});
