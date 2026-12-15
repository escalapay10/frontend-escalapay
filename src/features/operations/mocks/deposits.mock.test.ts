import { beforeEach, describe, expect, it } from 'vitest';
import { mockGetBalances, resetMockWallets } from '../../wallet/mocks/wallet.mock';
import { mockCreateDeposit, resetMockDeposits } from './deposits.mock';

/** Token del usuario demo: tiene USD 1000.00 (ver wallet.mock.ts). */
const DEMO = 'mock-token-mock-user-1';

let counter = 0;
function request(currency: 'USD' | 'EUR' | 'ARS', amount: string, idempotencyKey?: string) {
  counter += 1;
  return { currency, amount, idempotencyKey: idempotencyKey ?? `key-${counter}` };
}

const deposit = (token: string | null, req: ReturnType<typeof request>) =>
  mockCreateDeposit(token, req, 0);

async function usd() {
  const { balances } = await mockGetBalances(DEMO);
  return balances.find((balance) => balance.code === 'USD')?.amount;
}

describe('mockCreateDeposit (contrato de POST /api/deposits)', () => {
  beforeEach(() => {
    resetMockWallets();
    resetMockDeposits();
  });

  it('un depósito válido acredita el saldo y devuelve replayed: false', async () => {
    const result = await deposit(DEMO, request('USD', '100.5'));
    expect(result).toMatchObject({
      currency: 'USD',
      amount: '100.50',
      status: 'COMPLETED',
      replayed: false,
    });
    expect(result.transactionId).toEqual(expect.any(String));
    expect(await usd()).toBe('1100.50');
  });

  it('acepta exactamente el mínimo y el máximo de cada moneda', async () => {
    await expect(deposit(DEMO, request('USD', '2.00', 'a'))).resolves.toMatchObject({
      amount: '2.00',
    });
    await expect(deposit(DEMO, request('EUR', '5000', 'b'))).resolves.toMatchObject({
      amount: '5000.00',
    });
    await expect(deposit(DEMO, request('ARS', '1500', 'c'))).resolves.toMatchObject({
      amount: '1500.00',
    });
    await expect(deposit(DEMO, request('ARS', '8000000.00', 'd'))).resolves.toMatchObject({
      amount: '8000000.00',
    });
  });

  it.each([
    ['USD', '1.99', 'DEPOSIT_BELOW_MINIMUM'],
    ['EUR', '5000.01', 'DEPOSIT_ABOVE_MAXIMUM'],
    ['ARS', '1499.99', 'DEPOSIT_BELOW_MINIMUM'],
    ['ARS', '8000000.01', 'DEPOSIT_ABOVE_MAXIMUM'],
  ] as const)('%s %s: rechaza con %s', async (currency, amount, code) => {
    await expect(deposit(DEMO, request(currency, amount))).rejects.toMatchObject({ code });
  });

  it.each(['0', '0.00', '-5', '1.234', '12345678901234567', 'abc'])(
    'rechaza %s con INVALID_AMOUNT',
    async (amount) => {
      await expect(deposit(DEMO, request('USD', amount))).rejects.toMatchObject({
        code: 'INVALID_AMOUNT',
      });
    },
  );

  it('misma clave y mismos datos: devuelve el depósito original (replayed: true) sin acreditar otra vez', async () => {
    const first = await deposit(DEMO, request('USD', '100.00', 'k1'));
    const again = await deposit(DEMO, request('USD', '100', 'k1')); // "100" y "100.00" son el mismo importe
    expect(again).toEqual({ ...first, replayed: true });
    expect(await usd()).toBe('1100.00');
  });

  it('misma clave con otro importe o moneda: IDEMPOTENCY_CONFLICT', async () => {
    await deposit(DEMO, request('USD', '100.00', 'k1'));
    await expect(deposit(DEMO, request('USD', '50.00', 'k1'))).rejects.toMatchObject({
      code: 'IDEMPOTENCY_CONFLICT',
    });
    await expect(deposit(DEMO, request('EUR', '100.00', 'k1'))).rejects.toMatchObject({
      code: 'IDEMPOTENCY_CONFLICT',
    });
  });

  it('con 13,13 acredita pero la respuesta se pierde; el reintento con la misma clave no acredita dos veces', async () => {
    await expect(deposit(DEMO, request('USD', '13.13', 'lost'))).rejects.toMatchObject({
      code: 'NETWORK_ERROR',
    });
    expect(await usd()).toBe('1013.13');

    await expect(deposit(DEMO, request('USD', '13.13', 'lost'))).resolves.toMatchObject({
      replayed: true,
    });
    expect(await usd()).toBe('1013.13');
  });

  it('sin token: UNAUTHORIZED', async () => {
    await expect(deposit(null, request('USD', '10'))).rejects.toMatchObject({
      code: 'UNAUTHORIZED',
    });
  });
});
