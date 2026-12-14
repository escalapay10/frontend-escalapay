import axios from 'axios';
import { apiClient, getToken } from '../../lib/apiClient';
import { env } from '../../lib/env';
import type { Paginated, Transaction, TransactionsQuery } from '../../types';
import { mockGetTransactions } from './mocks/transactions.mock';
import { TRANSACTION_ERROR_MESSAGES, TransactionError } from './transactionError';

/** Traduce cualquier falla de axios a un TransactionError (la cancelación se deja pasar tal cual). */
export function toTransactionError(error: unknown): unknown {
  if (error instanceof TransactionError || axios.isCancel(error)) return error;

  if (axios.isAxiosError(error)) {
    const status = error.response?.status;

    // Sin respuesta (red caída, CORS) o error del servidor.
    if (!error.response || (status !== undefined && status >= 500)) {
      return new TransactionError('NETWORK_ERROR', TRANSACTION_ERROR_MESSAGES.NETWORK_ERROR);
    }
    // El 401 ya cierra la sesión desde el interceptor de apiClient.
    if (status === 401) {
      return new TransactionError('UNAUTHORIZED', TRANSACTION_ERROR_MESSAGES.UNAUTHORIZED);
    }
    if (status === 400) {
      return new TransactionError('VALIDATION_ERROR', TRANSACTION_ERROR_MESSAGES.VALIDATION_ERROR);
    }
  }
  return new TransactionError('UNKNOWN', TRANSACTION_ERROR_MESSAGES.UNKNOWN);
}

/**
 * GET /api/transactions (ruta protegida: el token va en Authorization). El usuario se identifica
 * por el token, nunca se envía un userId. Devuelve los movimientos del más nuevo al más viejo.
 * Los filtros que no se usan (undefined) no viajan en la URL: axios los omite solo.
 */
export async function getTransactions(
  query: TransactionsQuery = {},
  signal?: AbortSignal,
): Promise<Paginated<Transaction>> {
  if (env.useMocks) return mockGetTransactions(getToken(), query);
  try {
    const { data } = await apiClient.get<Paginated<Transaction>>('/transactions', {
      params: query,
      signal,
    });
    return data;
  } catch (error) {
    throw toTransactionError(error);
  }
}
