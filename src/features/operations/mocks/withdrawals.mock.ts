import type { Currency, Withdrawal, WithdrawalRequest } from '../../../types';
import { fromCents, toCents } from '../../../lib/money';
import { mockDebit } from '../../wallet/mocks/wallet.mock';
import { OPERATION_ERROR_MESSAGES, OperationError } from '../operationError';
import type { OperationErrorCode } from '../operationError';
import { randomUUID } from '../../../lib/uuid';

/**
 * Backend simulado del retiro (solo se usa con VITE_USE_MOCKS=true). Sigue el contrato real
 * de POST /api/withdrawals:
 * - mínimos por moneda: USD y EUR "2.00", ARS "1000.00" (WITHDRAWAL_BELOW_MINIMUM);
 * - saldo insuficiente: INSUFFICIENT_FUNDS;
 * - idempotencia por usuario: misma clave y mismos datos devuelve la operación original sin
 *   descontar otra vez; misma clave con otros datos es IDEMPOTENCY_CONFLICT.
 *
 * Para probar a mano la respuesta perdida: retirar exactamente 13,13. La operación se registra
 * pero la respuesta "no llega" (NETWORK_ERROR); al reintentar con los mismos datos el front
 * reutiliza la clave y el retiro NO se descuenta dos veces.
 */

const LATENCY_MS = 500;
const CURRENCIES: ReadonlyArray<Currency> = ['USD', 'EUR', 'ARS'];
const MINIMUM_CENTS: Record<Currency, bigint> = { USD: 200n, EUR: 200n, ARS: 100000n };
const LOST_RESPONSE_CENTS = 1313n;

interface Processed {
  currency: Currency;
  cents: bigint;
  withdrawal: Withdrawal;
}

/** Operaciones ya procesadas, por usuario y clave de idempotencia. */
const processed = new Map<string, Processed>();

/** Reinicia las operaciones simuladas (para los tests). */
export function resetMockWithdrawals(): void {
  processed.clear();
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function fail(code: OperationErrorCode): never {
  throw new OperationError(code, OPERATION_ERROR_MESSAGES[code]);
}

export async function mockCreateWithdrawal(
  token: string | null,
  request: WithdrawalRequest,
  latencyMs = LATENCY_MS,
): Promise<Withdrawal> {
  await wait(latencyMs);
  if (!token) fail('UNAUTHORIZED');

  const { currency, amount, idempotencyKey } = request;
  const cents = toCents(String(amount));
  if (!CURRENCIES.includes(currency) || cents === null || cents <= 0n || !idempotencyKey) {
    fail('VALIDATION_ERROR');
  }

  const dedupeKey = `${token}:${idempotencyKey}`;
  const previous = processed.get(dedupeKey);
  if (previous) {
    if (previous.currency !== currency || previous.cents !== cents) fail('IDEMPOTENCY_CONFLICT');
    return previous.withdrawal;
  }

  if (cents < MINIMUM_CENTS[currency]) fail('WITHDRAWAL_BELOW_MINIMUM');
  if (!mockDebit(token, currency, cents)) fail('INSUFFICIENT_FUNDS');

  const total = fromCents(cents);
  const withdrawal: Withdrawal = {
    transactionId: randomUUID(),
    type: 'WITHDRAWAL',
    currency,
    amount: total,
    feeAmount: '0.00',
    totalDebited: total,
    status: 'COMPLETED',
    createdAt: new Date().toISOString(),
  };
  processed.set(dedupeKey, { currency, cents, withdrawal });

  if (cents === LOST_RESPONSE_CENTS) fail('NETWORK_ERROR');
  return withdrawal;
}
