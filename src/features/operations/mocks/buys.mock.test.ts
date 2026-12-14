import { beforeEach, describe, expect, it } from 'vitest';
import { mockGetBalances, resetMockWallets } from '../../wallet/mocks/wallet.mock';
import { mockConfirmBuy, resetMockBuys } from './buys.mock';
import { mockCreateQuote, resetMockQuotes } from './quotes.mock';

/** El usuario demo de los mocks arranca con USD 1000.00. */
const DEMO = 'mock-token-mock-user-1';
const fast = { latencyMs: 0 };
const KEY = '11111111-1111-4111-8111-111111111111';
const OTHER_KEY = '22222222-2222-4222-8222-222222222222';

async function balancesOf(token: string) {
  const { balances } = await mockGetBalances(token);
  return Object.fromEntries(balances.map((b) => [b.code, b.amount]));
}

async function quote(amount = '100.00', options = {}) {
  return mockCreateQuote(
    DEMO,
    { sourceCurrency: 'USD', targetCurrency: 'EUR', amount, mode: 'SEND' },
    { ...fast, ...options },
  );
}

describe('mockConfirmBuy', () => {
  beforeEach(() => {
    resetMockWallets();
    resetMockQuotes();
    resetMockBuys();
  });

  it('debita el total en la moneda de origen y acredita lo cotizado en la de destino', async () => {
    const q = await quote();
    const buy = await mockConfirmBuy(DEMO, { quoteId: q.quoteId, idempotencyKey: KEY }, fast);

    expect(buy).toMatchObject({
      type: 'BUY',
      sourceAmount: '100.00',
      targetAmount: '91.08',
      feeAmount: '1.00',
      exchangeRate: '0.92',
      status: 'COMPLETED',
    });
    expect(await balancesOf(DEMO)).toMatchObject({ USD: '900.00', EUR: '91.08' });
  });

  it('reintentar con la misma clave devuelve la compra original y NO cobra dos veces', async () => {
    const q = await quote();
    const first = await mockConfirmBuy(DEMO, { quoteId: q.quoteId, idempotencyKey: KEY }, fast);
    const again = await mockConfirmBuy(DEMO, { quoteId: q.quoteId, idempotencyKey: KEY }, fast);

    expect(again).toEqual(first);
    expect(await balancesOf(DEMO)).toMatchObject({ USD: '900.00', EUR: '91.08' });
  });

  it('el reintento funciona aunque la cotización ya haya vencido (la clave se mira antes)', async () => {
    const q = await quote();
    const first = await mockConfirmBuy(DEMO, { quoteId: q.quoteId, idempotencyKey: KEY }, fast);
    const later = () => new Date(Date.now() + 120_000);
    await expect(
      mockConfirmBuy(DEMO, { quoteId: q.quoteId, idempotencyKey: KEY }, { ...fast, now: later }),
    ).resolves.toEqual(first);
  });

  it('otra clave sobre una cotización ya usada es QUOTE_ALREADY_USED', async () => {
    const q = await quote();
    await mockConfirmBuy(DEMO, { quoteId: q.quoteId, idempotencyKey: KEY }, fast);
    await expect(
      mockConfirmBuy(DEMO, { quoteId: q.quoteId, idempotencyKey: OTHER_KEY }, fast),
    ).rejects.toMatchObject({ code: 'QUOTE_ALREADY_USED' });
  });

  it('la misma clave con otra cotización es IDEMPOTENCY_CONFLICT', async () => {
    const q1 = await quote();
    const q2 = await quote('50.00');
    await mockConfirmBuy(DEMO, { quoteId: q1.quoteId, idempotencyKey: KEY }, fast);
    await expect(
      mockConfirmBuy(DEMO, { quoteId: q2.quoteId, idempotencyKey: KEY }, fast),
    ).rejects.toMatchObject({ code: 'IDEMPOTENCY_CONFLICT' });
  });

  it('una cotización vencida es QUOTE_EXPIRED y no toca el saldo', async () => {
    const q = await quote();
    const later = () => new Date(Date.now() + 61_000);
    await expect(
      mockConfirmBuy(DEMO, { quoteId: q.quoteId, idempotencyKey: KEY }, { ...fast, now: later }),
    ).rejects.toMatchObject({ code: 'QUOTE_EXPIRED' });
    expect(await balancesOf(DEMO)).toMatchObject({ USD: '1000.00', EUR: '0.00' });
  });

  it('sin saldo suficiente es INSUFFICIENT_FUNDS', async () => {
    const q = await quote('2000.00');
    await expect(
      mockConfirmBuy(DEMO, { quoteId: q.quoteId, idempotencyKey: KEY }, fast),
    ).rejects.toMatchObject({ code: 'INSUFFICIENT_FUNDS' });
  });

  it('la cotización de otro usuario se informa como QUOTE_NOT_FOUND', async () => {
    const q = await quote();
    await expect(
      mockConfirmBuy('otro-token', { quoteId: q.quoteId, idempotencyKey: KEY }, fast),
    ).rejects.toMatchObject({ code: 'QUOTE_NOT_FOUND' });
  });

  it('una clave que no es UUID es INVALID_IDEMPOTENCY_KEY', async () => {
    const q = await quote();
    await expect(
      mockConfirmBuy(DEMO, { quoteId: q.quoteId, idempotencyKey: 'abc' }, fast),
    ).rejects.toMatchObject({ code: 'INVALID_IDEMPOTENCY_KEY' });
  });

  it('con 14,14 el primer pedido se pierde sin registrar nada; el reintento a tiempo compra una sola vez', async () => {
    const q = await quote('14.14');
    await expect(
      mockConfirmBuy(DEMO, { quoteId: q.quoteId, idempotencyKey: KEY }, fast),
    ).rejects.toMatchObject({ code: 'NETWORK_ERROR' });
    expect(await balancesOf(DEMO)).toMatchObject({ USD: '1000.00' });

    await mockConfirmBuy(DEMO, { quoteId: q.quoteId, idempotencyKey: KEY }, fast);
    expect(await balancesOf(DEMO)).toMatchObject({ USD: '985.86' });
  });

  it('con 14,14, si se reintenta después del vencimiento responde QUOTE_EXPIRED y no cobra', async () => {
    const q = await quote('14.14');
    await mockConfirmBuy(DEMO, { quoteId: q.quoteId, idempotencyKey: KEY }, fast).catch(() => null);
    const later = () => new Date(Date.now() + 61_000);
    await expect(
      mockConfirmBuy(DEMO, { quoteId: q.quoteId, idempotencyKey: KEY }, { ...fast, now: later }),
    ).rejects.toMatchObject({ code: 'QUOTE_EXPIRED' });
    expect(await balancesOf(DEMO)).toMatchObject({ USD: '1000.00' });
  });
});
