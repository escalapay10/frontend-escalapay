import { useCallback, useEffect, useState } from 'react';
import type { Currency, Rate } from '../../types';
import { getRate } from './rates.api';
import { RATE_ERROR_MESSAGES, RateError } from './rateError';

export type RateState =
  { status: 'loading' } | { status: 'error'; message: string } | { status: 'success'; data: Rate };

/**
 * Carga la tasa de un par de monedas y expone un estado explícito (loading | error | success).
 * Mismo patrón que useBalances:
 * - Cada intento arranca en `loading`.
 * - Si el componente se desmonta, se reintenta o cambia el par, la petición en vuelo
 *   se cancela (AbortController) para que una respuesta vieja no pise el estado actual.
 */
export function useRate(from: Currency = 'USD', to: Currency = 'ARS') {
  const [state, setState] = useState<RateState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    getRate(from, to, controller.signal)
      .then((rate) => {
        if (controller.signal.aborted) return;
        setState({ status: 'success', data: rate });
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        const message = error instanceof RateError ? error.message : RATE_ERROR_MESSAGES.UNKNOWN;
        setState({ status: 'error', message });
      });

    return () => controller.abort();
  }, [from, to, attempt]);

  const reload = useCallback(() => {
    setState({ status: 'loading' });
    setAttempt((current) => current + 1);
  }, []);

  return { state, reload };
}
