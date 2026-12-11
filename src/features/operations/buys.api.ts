import { apiClient, getToken } from '../../lib/apiClient';
import { env } from '../../lib/env';
import type { Buy, BuyRequest } from '../../types';
import { mockConfirmBuy } from './mocks/buys.mock';
import { toBuyError } from './operationError';

/**
 * Confirma una compra de divisas: POST /api/transactions (contrato de Backend 1).
 * Se envía solo { quoteId, idempotencyKey }: el backend usa los importes y la tasa GUARDADOS
 * en la cotización, nunca valores calculados por el front.
 * Responde 201 (compra nueva) o 200 (misma clave y misma cotización: la compra original,
 * sin cobrar de nuevo); para la UI ambos son éxito.
 */
export async function confirmBuy(request: BuyRequest, signal?: AbortSignal): Promise<Buy> {
  if (env.useMocks) return mockConfirmBuy(getToken(), request);
  try {
    const { data } = await apiClient.post<Buy>('/transactions', request, { signal });
    return data;
  } catch (error) {
    throw toBuyError(error);
  }
}
