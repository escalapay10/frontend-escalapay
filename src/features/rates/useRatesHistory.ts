import { useCallback, useEffect, useState } from 'react';
import type { Currency } from '../../types';
import type { DateRange } from './dateRange';
import {
  RATE_HISTORY_ERROR_MESSAGES,
  RateHistoryError,
  getRateHistory,
  type RateHistory,
  type RateHistorySummary,
} from './ratesHistory.api';

/** Historial con resumen garantizado (solo en el estado success). */
export type RateHistoryWithSummary = Omit<RateHistory, 'summary'> & {
  summary: RateHistorySummary;
};

export type RateHistoryState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'empty' } // el back respondió bien, pero no hay puntos en ese período
  | { status: 'success'; data: RateHistoryWithSummary };

/** Decide si la respuesta tiene datos para dibujar o es el caso "sin datos" del contrato. */
function toState(history: RateHistory): RateHistoryState {
  if (history.points.length === 0 || history.summary === null) return { status: 'empty' };
  return { status: 'success', data: { ...history, summary: history.summary } };
}

/**
 * Carga el historial de un par para un rango de fechas.
 * - Cada combinación de par + fechas + intento tiene una "clave". Si el resultado guardado
 *   no corresponde a la clave actual, el estado es `loading`: así, al cambiar de período
 *   se ve el spinner y nunca el gráfico del período anterior.
 * - Si cambia el par, el período o se desmonta, la petición en vuelo se cancela.
 */
export function useRatesHistory(from: Currency, to: Currency, range: DateRange) {
  const { startDate, endDate } = range;
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ key: string; state: RateHistoryState } | null>(null);

  const requestKey = `${from}|${to}|${startDate}|${endDate}|${attempt}`;

  useEffect(() => {
    const controller = new AbortController();

    getRateHistory(from, to, { startDate, endDate }, controller.signal)
      .then((history) => {
        if (controller.signal.aborted) return;
        setResult({ key: requestKey, state: toState(history) });
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        const message =
          error instanceof RateHistoryError ? error.message : RATE_HISTORY_ERROR_MESSAGES.UNKNOWN;
        setResult({ key: requestKey, state: { status: 'error', message } });
      });

    return () => controller.abort();
  }, [from, to, startDate, endDate, requestKey]);

  const state: RateHistoryState =
    result !== null && result.key === requestKey ? result.state : { status: 'loading' };

  const reload = useCallback(() => setAttempt((current) => current + 1), []);

  return { state, reload };
}
