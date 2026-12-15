import type { Currency, Deposit, DepositRequest } from '../../../types';
import { fromCents, toCents } from '../../../lib/money';
import { randomUUID } from '../../../lib/uuid';
import { mockCredit } from '../../wallet/mocks/wallet.mock';
import { DEPOSIT_LIMITS } from '../depositLimits';
import { DEPOSIT_ERROR_MESSAGES, OperationError } from '../operationError';

/**
 * Backend simulado del depósito (solo se usa con VITE_USE_MOCKS=true). Sigue el contrato real
 * de POST /api/deposits:
 * - monto positivo, hasta 2 decimales y hasta 16 dígitos enteros (INVALID_AMOUNT);
 * - mínimo y máximo por moneda (DEPOSIT_BELOW_MINIMUM / DEPOSIT_ABOVE_MAXIMUM, ver depositLimits);
 * - idempotencia por usuario: misma clave y mismos datos devuelve el depósito original
 *   (replayed: true) sin acreditar otra vez; misma clave con otros datos es IDEMPOTENCY_CONFLICT.
 *
 * Para probar a mano la respuesta perdida: depositar exactamente 13,13. El depósito se acredita
 * pero la respuesta "no llega" (NETWORK_ERROR); al reintentar, el front reutiliza la clave y el
 * dinero NO se acredita dos veces.
 */

const LATENCY_MS = 500;
const CURRENCIES: ReadonlyArray<Currency> = ['USD', 'EUR', 'ARS'];
const LOST_RESPONSE_CENTS = 1313n;
const MAX_AMOUNT = /^\d{1,16}(\.\d{1,2})?$/;

interface Processed {
  currency: Currency;
  cents: bigint;
  deposit: Deposit;
}

/** Depósitos ya procesados, por usuario y clave de idempotencia. */
const processed = new Map<string, Processed>();

/** Reinicia los depósitos simulados (para los tests). */
export function resetMockDeposits(): void {
  processed.clear();
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function fail(code: keyof typeof DEPOSIT_ERROR_MESSAGES): never {
  throw new OperationError(code, DEPOSIT_ERROR_MESSAGES[code]);
}

export async function mockCreateDeposit(
  token: string | null,
  request: DepositRequest,
  latencyMs = LATENCY_MS,
): Promise<Deposit> {
  await wait(latencyMs);
  if (!token) fail('UNAUTHORIZED');

  const { currency, amount, idempotencyKey } = request;
  if (!CURRENCIES.includes(currency) || !idempotencyKey) fail('VALIDATION_ERROR');
  const cents = MAX_AMOUNT.test(String(amount)) ? toCents(String(amount)) : null;
  if (cents === null || cents <= 0n) fail('INVALID_AMOUNT');
  const limits = DEPOSIT_LIMITS[currency];
  if (cents < (toCents(limits.min) ?? 0n)) fail('DEPOSIT_BELOW_MINIMUM');
  if (cents > (toCents(limits.max) ?? 0n)) fail('DEPOSIT_ABOVE_MAXIMUM');

  const dedupeKey = `${token}:${idempotencyKey}`;
  const previous = processed.get(dedupeKey);
  if (previous) {
    if (previous.currency !== currency || previous.cents !== cents) fail('IDEMPOTENCY_CONFLICT');
    return { ...previous.deposit, replayed: true };
  }

  mockCredit(token, currency, cents);
  const deposit: Deposit = {
    transactionId: randomUUID(),
    currency,
    amount: fromCents(cents),
    status: 'COMPLETED',
    createdAt: new Date().toISOString(),
    replayed: false,
  };
  processed.set(dedupeKey, { currency, cents, deposit });

  if (cents === LOST_RESPONSE_CENTS) fail('NETWORK_ERROR');
  return deposit;
}
