import { useCallback, useEffect, useState } from 'react';
import type { Paginated, Transaction, TransactionsQuery } from '../../types';
import { TRANSACTION_ERROR_MESSAGES, TransactionError } from './transactionError';
import { getTransactions } from './transactions.api';

export type TransactionsState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'success'; data: Paginated<Transaction> };

/** Un pedido ya terminado (bien o mal), anotado con el pedido al que pertenece. */
type Settled = Exclude<TransactionsState, { status: 'loading' }>;

/** Identifica un pedido: mismos filtros + mismo intento = misma clave. */
function requestKey(query: TransactionsQuery, attempt: number): string {
  return JSON.stringify([
    query.type,
    query.currency,
    query.from,
    query.to,
    query.page,
    query.limit,
    attempt,
  ]);
}

/**
 * Carga los movimientos con los filtros y la página indicados y expone un estado explícito
 * (loading | error | success). Mismo patrón que useRate y useBalances, con una diferencia:
 * acá los filtros cambian seguido, así que el resultado guardado lleva la clave del pedido
 * al que pertenece. Si la clave no coincide con la actual (el usuario cambió un filtro o la
 * página), el estado es `loading` aunque todavía se vea el resultado anterior en memoria.
 * - Si el componente se desmonta o cambia un filtro, la petición en vuelo se cancela
 *   (AbortController) para que una respuesta vieja no pise el estado actual.
 */
export function useTransactions(query: TransactionsQuery = {}) {
  const { type, currency, from, to, page, limit } = query;
  const [attempt, setAttempt] = useState(0);
  const [settled, setSettled] = useState<{ key: string; result: Settled } | null>(null);

  const key = requestKey({ type, currency, from, to, page, limit }, attempt);

  useEffect(() => {
    const controller = new AbortController();

    getTransactions({ type, currency, from, to, page, limit }, controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return;
        setSettled({ key, result: { status: 'success', data } });
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        const message =
          error instanceof TransactionError
            ? error.message
            : TRANSACTION_ERROR_MESSAGES.UNKNOWN;
        setSettled({ key, result: { status: 'error', message } });
      });

    return () => controller.abort();
  }, [key, type, currency, from, to, page, limit]);

  const reload = useCallback(() => {
    setAttempt((current) => current + 1);
  }, []);

  const state: TransactionsState =
    settled !== null && settled.key === key ? settled.result : { status: 'loading' };

  return { state, reload };
}
