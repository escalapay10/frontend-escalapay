import type { Currency, QuoteRequest, QuoteResponse } from '../../../types';
import { fromCents, toCents } from '../../../lib/money';
import { randomUUID } from '../../../lib/uuid';
import { QUOTE_ERROR_MESSAGES, OperationError } from '../operationError';
import { QUOTE_MINIMUM, QUOTE_TTL_SECONDS } from '../quoteLimits';

/**
 * Backend simulado del cotizador (solo con VITE_USE_MOCKS=true). Sigue el contrato de
 * POST /api/quotes:
 * - comisión = redondear(importe × 1 / 100, 2); se convierte el resto;
 * - recibido = redondear(importe a convertir × tasa, 2), mitad hacia arriba;
 * - mínimos por moneda de origen y vigencia de 60 s.
 * Todo en centavos enteros (bigint): con dinero no se usa coma flotante.
 *
 * Para probar a mano el error de proveedores: cotizar exactamente 503 (FX_PROVIDERS_UNAVAILABLE).
 */

const LATENCY_MS = 500;
const FEE_PERCENTAGE = 1;
const FX_DOWN_CENTS = 50300n;
const CURRENCIES: ReadonlyArray<Currency> = ['USD', 'EUR', 'ARS'];

/** Tasas de referencia de mentira, en millonésimas (para hacer la cuenta con enteros). */
const RATE_MICROS: Record<Currency, Partial<Record<Currency, bigint>>> = {
  USD: { EUR: 920000n, ARS: 1050000000n },
  EUR: { USD: 1087000n, ARS: 1141500000n },
  ARS: { USD: 952n, EUR: 876n },
};

/** Cotizaciones guardadas, como en la tabla quotes del backend. */
export interface StoredQuote {
  token: string;
  quote: QuoteResponse;
  usedAt: string | null;
}
const stored = new Map<string, StoredQuote>();

/** Reinicia las cotizaciones simuladas (para los tests). */
export function resetMockQuotes(): void {
  stored.clear();
}

/** Lo usa el mock de la compra para confirmar una cotización. */
export function findMockQuote(quoteId: string): StoredQuote | undefined {
  return stored.get(quoteId);
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function fail(code: keyof typeof QUOTE_ERROR_MESSAGES): never {
  throw new OperationError(code, QUOTE_ERROR_MESSAGES[code]);
}

/** a × b / divisor, redondeado al más cercano con la mitad hacia arriba (valores positivos). */
function roundDiv(value: bigint, divisor: bigint): bigint {
  return (value * 2n + divisor) / (divisor * 2n);
}

export async function mockCreateQuote(
  token: string | null,
  request: QuoteRequest,
  options: { latencyMs?: number; ttlSeconds?: number; now?: () => Date } = {},
): Promise<QuoteResponse> {
  const {
    latencyMs = LATENCY_MS,
    ttlSeconds = QUOTE_TTL_SECONDS,
    now = () => new Date(),
  } = options;
  await wait(latencyMs);
  if (!token) fail('UNAUTHORIZED');

  const { sourceCurrency, targetCurrency, amount, mode } = request;
  if (
    !CURRENCIES.includes(sourceCurrency) ||
    !CURRENCIES.includes(targetCurrency) ||
    mode !== 'SEND'
  ) {
    fail('VALIDATION_ERROR');
  }
  if (sourceCurrency === targetCurrency) fail('SAME_CURRENCY');

  const cents = toCents(String(amount));
  if (cents === null || cents <= 0n) fail('QUOTE_AMOUNT_OUT_OF_RANGE');
  if (cents < (toCents(QUOTE_MINIMUM[sourceCurrency]) ?? 0n)) fail('QUOTE_AMOUNT_BELOW_MINIMUM');
  if (cents === FX_DOWN_CENTS) fail('FX_PROVIDERS_UNAVAILABLE');

  const rateMicros = RATE_MICROS[sourceCurrency][targetCurrency] ?? 0n;
  const feeCents = roundDiv(cents * BigInt(FEE_PERCENTAGE), 100n);
  const convertCents = cents - feeCents;
  const targetCents = roundDiv(convertCents * rateMicros, 1_000_000n);
  if (targetCents <= 0n) fail('QUOTE_AMOUNT_OUT_OF_RANGE');

  const created = now();
  const quote: QuoteResponse = {
    quoteId: randomUUID(),
    mode: 'SEND',
    sourceCurrency,
    targetCurrency,
    sourceAmount: fromCents(cents),
    feePercentage: FEE_PERCENTAGE,
    feeAmount: fromCents(feeCents),
    amountToConvert: fromCents(convertCents),
    exchangeRate: Number(rateMicros) / 1_000_000,
    targetAmount: fromCents(targetCents),
    provider: 'frankfurter',
    createdAt: created.toISOString(),
    expiresAt: new Date(created.getTime() + ttlSeconds * 1000).toISOString(),
  };
  stored.set(quote.quoteId, { token, quote, usedAt: null });
  return quote;
}
