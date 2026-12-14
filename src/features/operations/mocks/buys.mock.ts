import type { Buy, BuyRequest } from '../../../types';
import { toCents } from '../../../lib/money';
import { randomUUID } from '../../../lib/uuid';
import { mockCredit, mockDebit } from '../../wallet/mocks/wallet.mock';
import { BUY_ERROR_MESSAGES, OperationError } from '../operationError';
import { findMockQuote } from './quotes.mock';

/**
 * Backend simulado de la confirmación de compra (solo con VITE_USE_MOCKS=true). Sigue el
 * contrato de Backend 1 (POST /api/transactions), en el mismo orden que el servicio real:
 * 1. valida formato UUID de quoteId e idempotencyKey;
 * 2. cotización inexistente o de otro usuario → QUOTE_NOT_FOUND;
 * 3. busca la clave de idempotencia ANTES de mirar el vencimiento: misma clave y misma
 *    cotización devuelve la compra original (aunque la cotización ya haya vencido);
 *    misma clave con otra cotización → IDEMPOTENCY_CONFLICT;
 * 4. vencida → QUOTE_EXPIRED; usada → QUOTE_ALREADY_USED;
 * 5. saldo → INSUFFICIENT_FUNDS; si alcanza, debita origen, acredita destino y marca usada.
 *
 * Para probar a mano la respuesta perdida: cotizar exactamente 13,13. La compra se registra
 * pero la respuesta "no llega" (NETWORK_ERROR); al reintentar, el front usa la misma clave y
 * no se cobra dos veces.
 *
 * Para probar el pedido perdido: cotizar exactamente 14,14. El primer "Confirmar" no llega al
 * backend (NETWORK_ERROR, no se registra nada). Si se reintenta antes de que venza, la compra
 * se hace; si se espera a que venza (60 s), responde QUOTE_EXPIRED: así se ve en pantalla el
 * caso "no se realizó la compra" después de una respuesta desconocida.
 */

const LATENCY_MS = 600;
const LOST_RESPONSE_CENTS = 1313n;
/** Con 14,14 el PRIMER pedido de cada cotización se pierde antes de llegar al backend. */
const LOST_REQUEST_CENTS = 1414n;
const lostRequests = new Set<string>();
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Compras ya procesadas, por usuario y clave de idempotencia. */
const processed = new Map<string, { quoteId: string; buy: Buy }>();

/** Reinicia las compras simuladas (para los tests). */
export function resetMockBuys(): void {
  processed.clear();
  lostRequests.clear();
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function fail(code: keyof typeof BUY_ERROR_MESSAGES): never {
  throw new OperationError(code, BUY_ERROR_MESSAGES[code]);
}

export async function mockConfirmBuy(
  token: string | null,
  request: BuyRequest,
  options: { latencyMs?: number; now?: () => Date } = {},
): Promise<Buy> {
  const { latencyMs = LATENCY_MS, now = () => new Date() } = options;
  await wait(latencyMs);
  if (!token) fail('UNAUTHORIZED');

  const { quoteId, idempotencyKey } = request;
  if (!UUID.test(quoteId)) fail('INVALID_QUOTE_ID');
  if (!UUID.test(idempotencyKey)) fail('INVALID_IDEMPOTENCY_KEY');

  const stored = findMockQuote(quoteId);
  if (!stored || stored.token !== token) fail('QUOTE_NOT_FOUND');

  if (toCents(stored.quote.sourceAmount) === LOST_REQUEST_CENTS && !lostRequests.has(quoteId)) {
    lostRequests.add(quoteId);
    fail('NETWORK_ERROR');
  }

  const dedupeKey = `${token}:${idempotencyKey}`;
  const previous = processed.get(dedupeKey);
  if (previous) {
    if (previous.quoteId !== quoteId) fail('IDEMPOTENCY_CONFLICT');
    return previous.buy;
  }

  const { quote } = stored;
  if (now().getTime() >= new Date(quote.expiresAt).getTime()) fail('QUOTE_EXPIRED');
  if (stored.usedAt) fail('QUOTE_ALREADY_USED');

  const sourceCents = toCents(quote.sourceAmount) ?? 0n;
  if (!mockDebit(token, quote.sourceCurrency, sourceCents)) fail('INSUFFICIENT_FUNDS');
  mockCredit(token, quote.targetCurrency, toCents(quote.targetAmount) ?? 0n);
  stored.usedAt = now().toISOString();

  const buy: Buy = {
    transactionId: randomUUID(),
    type: 'BUY',
    sourceCurrency: quote.sourceCurrency,
    sourceAmount: quote.sourceAmount,
    targetCurrency: quote.targetCurrency,
    targetAmount: quote.targetAmount,
    feeAmount: quote.feeAmount,
    exchangeRate: String(quote.exchangeRate),
    status: 'COMPLETED',
    createdAt: stored.usedAt,
  };
  processed.set(dedupeKey, { quoteId, buy });

  if (sourceCents === LOST_RESPONSE_CENTS) fail('NETWORK_ERROR');
  return buy;
}
