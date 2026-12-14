import { beforeEach, describe, expect, it } from 'vitest';
import type { QuoteRequest } from '../../../types';
import { mockCreateQuote, resetMockQuotes } from './quotes.mock';

const fast = { latencyMs: 0 };
const req = (overrides: Partial<QuoteRequest> = {}): QuoteRequest => ({
  sourceCurrency: 'USD',
  targetCurrency: 'EUR',
  amount: '100.00',
  mode: 'SEND',
  ...overrides,
});

describe('mockCreateQuote', () => {
  beforeEach(() => resetMockQuotes());

  it('calcula como el contrato: 1 % de comisión y después importe × tasa', async () => {
    const quote = await mockCreateQuote('t', req(), fast);
    expect(quote).toMatchObject({
      sourceAmount: '100.00',
      feeAmount: '1.00',
      amountToConvert: '99.00',
      exchangeRate: 0.92,
      targetAmount: '91.08',
      feePercentage: 1,
      mode: 'SEND',
    });
  });

  it('redondea la comisión al centavo, con la mitad hacia arriba', async () => {
    // 1 % de 10,50 = 0,105 → 0,11
    const quote = await mockCreateQuote('t', req({ amount: '10.50' }), fast);
    expect(quote.feeAmount).toBe('0.11');
    expect(quote.amountToConvert).toBe('10.39');
  });

  it('vence a los 60 segundos de creada', async () => {
    const now = () => new Date('2026-12-10T12:00:00.000Z');
    const quote = await mockCreateQuote('t', req(), { ...fast, now });
    expect(quote.createdAt).toBe('2026-12-10T12:00:00.000Z');
    expect(quote.expiresAt).toBe('2026-12-10T12:01:00.000Z');
  });

  it.each([
    [req({ targetCurrency: 'USD' }), 'SAME_CURRENCY'],
    [req({ amount: '4.99' }), 'QUOTE_AMOUNT_BELOW_MINIMUM'],
    [req({ sourceCurrency: 'ARS', amount: '9999.99' }), 'QUOTE_AMOUNT_BELOW_MINIMUM'],
    [req({ amount: '503.00' }), 'FX_PROVIDERS_UNAVAILABLE'],
  ])('rechaza con el code del contrato (%#)', async (request, code) => {
    await expect(mockCreateQuote('t', request, fast)).rejects.toMatchObject({ code });
  });

  it('sin sesión es UNAUTHORIZED', async () => {
    await expect(mockCreateQuote(null, req(), fast)).rejects.toMatchObject({
      code: 'UNAUTHORIZED',
    });
  });
});
