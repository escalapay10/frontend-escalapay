import { useCallback, useEffect, useState } from 'react';
import { toBalancesViewModel } from './balances.viewmodel';
import type { BalancesViewModel } from './balances.viewmodel';
import { getBalances } from './wallet.api';
import { WALLET_ERROR_MESSAGES, WalletError } from './walletError';

export type BalancesState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'success'; data: BalancesViewModel };

/**
 * Carga los saldos de la billetera y expone un estado explícito (loading | error | success).
 * - Cada intento arranca en `loading` (se descartan los datos anteriores).
 * - Si el componente se desmonta o se reintenta, la petición en vuelo se cancela
 *   (AbortController) para que una respuesta vieja no pise el estado actual.
 */
export function useBalances() {
  const [state, setState] = useState<BalancesState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    getBalances(controller.signal)
      .then((response) => {
        if (controller.signal.aborted) return;
        setState({ status: 'success', data: toBalancesViewModel(response) });
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        const message =
          error instanceof WalletError ? error.message : WALLET_ERROR_MESSAGES.UNKNOWN;
        setState({ status: 'error', message });
      });

    return () => controller.abort();
  }, [attempt]);

  const reload = useCallback(() => {
    setState({ status: 'loading' });
    setAttempt((current) => current + 1);
  }, []);

  return { state, reload };
}
