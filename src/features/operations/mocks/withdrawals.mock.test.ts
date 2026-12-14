import { beforeEach, describe, expect, it } from 'vitest';
import { resetMockWallets } from '../../wallet/mocks/wallet.mock';
import { mockCreateWithdrawal, resetMockWithdrawals } from './withdrawals.mock';

/** Token del usuario demo: tiene USD 1000.00 (ver wallet.mock.ts). */
const DEMO = 'mock-token-mock-user-1';
const NEW_ACCOUNT = 'mock-token-otra-cuenta';

let counter = 0;
function request(currency: 'USD' | 'EUR' | 'ARS', amount: string, idempotencyKey?: string) {
  counter += 1;
  return { currency, amount, idempotencyKey: idempotencyKey ?? `key-${counter}` };
}

const withdraw = (token: string | null, req: ReturnType<typeof request>) =>
  mockCreateWithdrawal(token, req, 0);

describe('mockCreateWithdrawal (contrato de POST /api/withdrawals)', () => {
  beforeEach(() => {
    resetMockWallets();
    resetMockWithdrawals();
  });

  it('un retiro válido devuelve la operación con comisión 0.00 y estado COMPLETED', async () => {
    const result = await withdraw(DEMO, request('USD', '100.5'));
    expect(result).toMatchObject({
      type: 'WITHDRAWAL',
      currency: 'USD',
      amount: '100.50',
      feeAmount: '0.00',
      totalDebited: '100.50',
      status: 'COMPLETED',
    });
    expect(result.transactionId).toEqual(expect.any(String));
  });

  it('respeta los mínimos por moneda (USD y EUR 2.00, ARS 1000.00)', async () => {
    await expect(withdraw(DEMO, request('USD', '1.99'))).rejects.toMatchObject({
      code: 'WITHDRAWAL_BELOW_MINIMUM',
    });
    await expect(withdraw(DEMO, request('ARS', '999.99'))).rejects.toMatchObject({
      code: 'WITHDRAWAL_BELOW_MINIMUM',
    });
    await expect(withdraw(DEMO, request('USD', '2.00'))).resolves.toMatchObject({
      amount: '2.00',
    });
  });

  it('con saldo insuficiente informa INSUFFICIENT_FUNDS y no descuenta nada', async () => {
    await expect(withdraw(DEMO, request('USD', '1000.01'))).rejects.toMatchObject({
      code: 'INSUFFICIENT_FUNDS',
    });
    // el saldo sigue intacto: se puede retirar todo
    await expect(withdraw(DEMO, request('USD', '1000.00'))).resolves.toBeDefined();
    await expect(withdraw(NEW_ACCOUNT, request('USD', '2.00'))).rejects.toMatchObject({
      code: 'INSUFFICIENT_FUNDS',
    });
  });

  it('misma clave y mismos datos: devuelve la operación original SIN descontar otra vez', async () => {
    const first = await withdraw(DEMO, request('USD', '100.00', 'k1'));
    const again = await withdraw(DEMO, request('USD', '100', 'k1')); // "100" y "100.00" son el mismo importe
    expect(again.transactionId).toBe(first.transactionId);
    expect(again.createdAt).toBe(first.createdAt);

    // solo se descontó una vez: quedan exactamente 900.00
    await expect(withdraw(DEMO, request('USD', '900.01'))).rejects.toMatchObject({
      code: 'INSUFFICIENT_FUNDS',
    });
    await expect(withdraw(DEMO, request('USD', '900.00'))).resolves.toBeDefined();
  });

  it('misma clave con otro importe o moneda: IDEMPOTENCY_CONFLICT', async () => {
    await withdraw(DEMO, request('USD', '100.00', 'k2'));
    await expect(withdraw(DEMO, request('USD', '50.00', 'k2'))).rejects.toMatchObject({
      code: 'IDEMPOTENCY_CONFLICT',
    });
    await expect(withdraw(DEMO, request('EUR', '100.00', 'k2'))).rejects.toMatchObject({
      code: 'IDEMPOTENCY_CONFLICT',
    });
  });

  it('la clave se interpreta dentro de cada usuario', async () => {
    await withdraw(DEMO, request('USD', '100.00', 'compartida'));
    await expect(withdraw(NEW_ACCOUNT, request('USD', '2.00', 'compartida'))).rejects.toMatchObject(
      {
        code: 'INSUFFICIENT_FUNDS', // no es conflicto ni la operación del otro usuario
      },
    );
  });

  it('rechaza datos inválidos (VALIDATION_ERROR) y la falta de token (UNAUTHORIZED)', async () => {
    const invalid = [
      { ...request('USD', '10.00'), currency: 'BTC' as never },
      request('USD', '10.123'),
      request('USD', '0.00'),
      request('USD', '-5'),
      { ...request('USD', '10.00'), idempotencyKey: '' },
    ];
    for (const req of invalid) {
      await expect(withdraw(DEMO, req)).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    }
    await expect(withdraw(null, request('USD', '10.00'))).rejects.toMatchObject({
      code: 'UNAUTHORIZED',
    });
  });

  it('retirar 13,13 simula una respuesta perdida: se registra, y reintentar con la misma clave no descuenta dos veces', async () => {
    await expect(withdraw(DEMO, request('USD', '13.13', 'perdida'))).rejects.toMatchObject({
      code: 'NETWORK_ERROR',
    });
    const retry = await withdraw(DEMO, request('USD', '13.13', 'perdida'));
    expect(retry).toMatchObject({ amount: '13.13', status: 'COMPLETED' });

    // se descontó una sola vez: quedan 986.87
    await expect(withdraw(DEMO, request('USD', '986.88'))).rejects.toMatchObject({
      code: 'INSUFFICIENT_FUNDS',
    });
    await expect(withdraw(DEMO, request('USD', '986.87'))).resolves.toBeDefined();
  });
});
