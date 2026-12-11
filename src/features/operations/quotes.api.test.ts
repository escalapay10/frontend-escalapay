import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { setToken, setUnauthorizedHandler } from '../../lib/apiClient';
import type { QuoteRequest, QuoteResponse } from '../../types';
import { isOutcomeUnknown, QUOTE_ERROR_MESSAGES } from './operationError';
import { createQuote } from './quotes.api';
import { backendResponds, backendUnreachable, restoreBackend } from './testing/mockBackend';
import type { SeenRequest } from './testing/mockBackend';

/** Respuesta REAL de POST /api/quotes (ejemplo del contrato de Backend 2). */
const backendQuote: QuoteResponse = {
  quoteId: '550e8400-e29b-41d4-a716-446655440000',
  mode: 'SEND',
  sourceCurrency: 'USD',
  targetCurrency: 'EUR',
  sourceAmount: '100.00',
  feePercentage: 1,
  feeAmount: '1.00',
  amountToConvert: '99.00',
  exchangeRate: 0.92,
  targetAmount: '91.08',
  provider: 'frankfurter',
  createdAt: '2026-11-26T16:30:00.000Z',
  expiresAt: '2026-11-26T16:31:00.000Z',
};

const request: QuoteRequest = {
  sourceCurrency: 'USD',
  targetCurrency: 'EUR',
  amount: '100.00',
  mode: 'SEND',
};

describe('createQuote (backend real)', () => {
  beforeEach(() => {
    window.localStorage.clear();
    setUnauthorizedHandler(() => undefined);
  });
  afterEach(() => {
    restoreBackend();
    setUnauthorizedHandler(null);
  });

  it('hace POST /quotes con el token y SOLO los campos del contrato, y devuelve la cotización tal cual', async () => {
    setToken('JWT');
    let seen: SeenRequest = {};
    backendResponds(201, backendQuote, (s) => (seen = s));

    await expect(createQuote(request)).resolves.toEqual(backendQuote);
    expect(seen).toEqual({ method: 'post', url: '/quotes', auth: 'Bearer JWT', body: request });
  });

  it.each([
    [400, 'SAME_CURRENCY'],
    [400, 'QUOTE_AMOUNT_BELOW_MINIMUM'],
    [400, 'QUOTE_AMOUNT_OUT_OF_RANGE'],
    [400, 'VALIDATION_ERROR'],
  ])('un %i con code %s se informa con ese code y un mensaje en español', async (status, code) => {
    backendResponds(status, { message: 'texto del backend', code });
    const error = await createQuote(request).catch((e: unknown) => e);
    expect(error).toMatchObject({ code });
    expect(error).not.toMatchObject({ message: 'texto del backend' });
  });

  it('un 503 FX_PROVIDERS_UNAVAILABLE es definitivo y usa el texto acordado por el equipo', async () => {
    backendResponds(503, { message: 'No rate', code: 'FX_PROVIDERS_UNAVAILABLE' });
    const error = await createQuote(request).catch((e: unknown) => e);
    expect(error).toMatchObject({
      code: 'FX_PROVIDERS_UNAVAILABLE',
      message: QUOTE_ERROR_MESSAGES.FX_PROVIDERS_UNAVAILABLE,
    });
    // Cotizar no mueve dinero: no hay "resultado desconocido" que proteger
    expect(isOutcomeUnknown(error)).toBe(false);
  });

  it('sin respuesta es NETWORK_ERROR, y el mensaje aclara que el saldo no cambió', async () => {
    backendUnreachable();
    await expect(createQuote(request)).rejects.toMatchObject({
      code: 'NETWORK_ERROR',
      message: expect.stringContaining('Tu saldo no fue modificado'),
    });
  });

  it('un 401 es UNAUTHORIZED', async () => {
    backendResponds(401, { message: 'Token inválido' });
    await expect(createQuote(request)).rejects.toMatchObject({ code: 'UNAUTHORIZED' });
  });

  it('un code que coincide con un nombre heredado de los objetos (toString) se trata como desconocido', async () => {
    backendResponds(400, { message: 'texto del backend', code: 'toString' });
    const error = await createQuote(request).catch((e: unknown) => e);
    expect(error).toMatchObject({ code: 'UNKNOWN', message: QUOTE_ERROR_MESSAGES.UNKNOWN });
  });
});
