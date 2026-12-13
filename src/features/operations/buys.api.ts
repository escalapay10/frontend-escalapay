import { apiClient, getToken } from '../../lib/apiClient';
import { env } from '../../lib/env';
import type { Buy, BuyRequest, BuyRequestBody } from '../../types';
import { mockConfirmBuy } from './mocks/buys.mock';
import { toBuyError } from './operationError';

/**
 * Confirma una compra de divisas: POST /api/transactions (contrato de Backend 1).
 * Se envía { type: "BUY", quoteId, idempotencyKey }: el backend usa los importes y la tasa
 * GUARDADOS en la cotización, nunca valores calculados por el front. `type` lo exige porque
 * /transactions es un endpoint común a varios tipos de operación.
 * Responde 201 (compra nueva) o 200 (misma clave y misma cotización: la compra original,
 * sin cobrar de nuevo); para la UI ambos son éxito.
 */
export async function confirmBuy(request: BuyRequest, signal?: AbortSignal): Promise<Buy> {
  if (env.useMocks) return mockConfirmBuy(getToken(), request);
  try {
    const body: BuyRequestBody = { type: 'BUY', ...request };
    const { data } = await apiClient.post<Buy>('/transactions', body, { signal });
    return data;
  } catch (error) {
    throw toBuyError(error);
  }
}
