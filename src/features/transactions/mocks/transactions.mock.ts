import type {
  Currency,
  Paginated,
  Transaction,
  TransactionsQuery,
  TransactionType,
} from '../../../types';
import { TRANSACTION_ERROR_MESSAGES, TransactionError } from '../transactionError';
import type { TransactionErrorCode } from '../transactionError';

/**
 * Backend simulado de Movimientos (solo se usa con VITE_USE_MOCKS=true). Sigue el contrato
 * confirmado de GET /api/transactions:
 * - tipos DEPOSIT, BUY y WITHDRAWAL (las conversiones se registran como BUY);
 * - DEPOSIT llega con sourceCurrency/sourceAmount en null; WITHDRAWAL con targetCurrency/
 *   targetAmount en null; exchangeRate y provider en null cuando no hubo cotización;
 * - orden: más nuevo primero; el filtro currency busca en origen O destino;
 * - from/to son "YYYY-MM-DD" (UTC) y `to` incluye el día completo;
 * - page desde 1 (por defecto 1), limit por defecto 20 y máximo 100;
 * - `total` cuenta solo los movimientos que cumplen los filtros.
 *
 * Son 25 movimientos fijos (no aleatorios) para que haya 2 páginas con el limit por defecto
 * y los tests sean repetibles.
 */

const LATENCY_MS = 400;
const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;
const TOTAL_MOCKS = 25;
const TYPES: ReadonlyArray<TransactionType> = ['DEPOSIT', 'BUY', 'WITHDRAWAL'];
const CURRENCIES: ReadonlyArray<Currency> = ['USD', 'EUR', 'ARS'];
const DATE_FORMAT = /^\d{4}-\d{2}-\d{2}$/;

/** Fecha del movimiento más nuevo (fija, para que los datos no cambien entre corridas). */
const NEWEST_MS = Date.UTC(2026, 11, 8, 15, 0, 0);
const STEP_MS = 30 * 60 * 60 * 1000;

type Template = Omit<Transaction, 'id' | 'createdAt'>;

/** Seis movimientos tipo que se repiten en ciclo, con montos coherentes con una comisión del 1 %. */
const TEMPLATES: ReadonlyArray<Template> = [
  {
    type: 'DEPOSIT',
    status: 'COMPLETED',
    sourceCurrency: null,
    sourceAmount: null,
    targetCurrency: 'USD',
    targetAmount: '1000.00',
    feeAmount: '0.00',
    exchangeRate: null,
    provider: null,
  },
  {
    type: 'BUY',
    status: 'COMPLETED',
    sourceCurrency: 'USD',
    sourceAmount: '100.00',
    targetCurrency: 'ARS',
    targetAmount: '126249.75',
    feeAmount: '1.00',
    exchangeRate: 1275.25,
    provider: 'frankfurter',
  },
  {
    type: 'WITHDRAWAL',
    status: 'COMPLETED',
    sourceCurrency: 'USD',
    sourceAmount: '50.00',
    targetCurrency: null,
    targetAmount: null,
    feeAmount: '0.00',
    exchangeRate: null,
    provider: null,
  },
  {
    type: 'BUY',
    status: 'COMPLETED',
    sourceCurrency: 'EUR',
    sourceAmount: '200.00',
    targetCurrency: 'USD',
    targetAmount: '213.84',
    feeAmount: '2.00',
    exchangeRate: 1.08,
    provider: 'exchange-rate-api',
  },
  {
    type: 'DEPOSIT',
    status: 'COMPLETED',
    sourceCurrency: null,
    sourceAmount: null,
    targetCurrency: 'ARS',
    targetAmount: '50000.00',
    feeAmount: '0.00',
    exchangeRate: null,
    provider: null,
  },
  {
    type: 'BUY',
    status: 'COMPLETED',
    sourceCurrency: 'ARS',
    sourceAmount: '100000.00',
    targetCurrency: 'EUR',
    targetAmount: '56.03',
    feeAmount: '1000.00',
    exchangeRate: 0.000566,
    provider: 'frankfurter',
  },
];

/** Los 25 movimientos simulados, del más nuevo al más viejo. */
const ALL_TRANSACTIONS: ReadonlyArray<Transaction> = Array.from(
  { length: TOTAL_MOCKS },
  (_, index) => ({
    ...TEMPLATES[index % TEMPLATES.length],
    id: `mock-tx-${String(index + 1).padStart(3, '0')}`,
    createdAt: new Date(NEWEST_MS - index * STEP_MS).toISOString(),
  }),
);

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function fail(code: TransactionErrorCode): never {
  throw new TransactionError(code, TRANSACTION_ERROR_MESSAGES[code]);
}

function isValidDate(value: string): boolean {
  return DATE_FORMAT.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`));
}

/** Equivale a GET /api/transactions: el usuario se identifica por el token. */
export async function mockGetTransactions(
  token: string | null,
  query: TransactionsQuery = {},
  latencyMs = LATENCY_MS,
): Promise<Paginated<Transaction>> {
  await wait(latencyMs);
  if (!token) fail('UNAUTHORIZED');

  const { type, currency, from, to, page = 1, limit = DEFAULT_LIMIT } = query;

  // Mismas reglas que el backend real: lo inválido es VALIDATION_ERROR (400).
  if (type !== undefined && !TYPES.includes(type)) fail('VALIDATION_ERROR');
  if (currency !== undefined && !CURRENCIES.includes(currency)) fail('VALIDATION_ERROR');
  if (from !== undefined && !isValidDate(from)) fail('VALIDATION_ERROR');
  if (to !== undefined && !isValidDate(to)) fail('VALIDATION_ERROR');
  if (from !== undefined && to !== undefined && from > to) fail('VALIDATION_ERROR');
  if (!Number.isInteger(page) || page < 1) fail('VALIDATION_ERROR');
  if (!Number.isInteger(limit) || limit < 1 || limit > MAX_LIMIT) fail('VALIDATION_ERROR');

  const filtered = ALL_TRANSACTIONS.filter((transaction) => {
    // createdAt es ISO en UTC: sus primeros 10 caracteres son el día "YYYY-MM-DD".
    const day = transaction.createdAt.slice(0, 10);
    if (type !== undefined && transaction.type !== type) return false;
    if (
      currency !== undefined &&
      transaction.sourceCurrency !== currency &&
      transaction.targetCurrency !== currency
    ) {
      return false;
    }
    if (from !== undefined && day < from) return false;
    if (to !== undefined && day > to) return false;
    return true;
  });

  const start = (page - 1) * limit;
  return {
    items: filtered.slice(start, start + limit),
    page,
    limit,
    total: filtered.length,
  };
}
