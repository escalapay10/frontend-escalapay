import { apiClient, getToken } from '../../lib/apiClient';
import { env } from '../../lib/env';
import type { Deposit, DepositRequest, DepositResponse } from '../../types';
import { mockCreateDeposit } from './mocks/deposits.mock';
import { toDepositError } from './operationError';

/**
 * Pasa la respuesta del backend (transacción anidada y en snake_case) al formato de la UI.
 * Si falta algún campo opcional, se completa con lo que mandó la persona: el depósito igual
 * se hizo y no hay que mostrar un error por un dato de presentación.
 */
export function toDeposit(data: DepositResponse, request: DepositRequest): Deposit {
  const transaction = data?.transaction;
  return {
    transactionId: transaction?.id ?? '',
    currency: transaction?.target_currency ?? request.currency,
    amount: transaction?.target_amount ?? request.amount,
    status: transaction?.status ?? 'COMPLETED',
    createdAt: transaction?.created_at ?? new Date().toISOString(),
    replayed: data?.replayed === true,
  };
}

/**
 * POST /api/deposits. El usuario se identifica por el token (no se envía userId ni walletId).
 * Responde 201 (depósito nuevo) o 200 (misma clave y mismos datos: devuelve el depósito original
 * sin acreditar otra vez); para la UI ambos son éxito.
 */
export async function createDeposit(
  request: DepositRequest,
  signal?: AbortSignal,
): Promise<Deposit> {
  if (env.useMocks) return mockCreateDeposit(getToken(), request);
  try {
    const { data } = await apiClient.post<DepositResponse>('/deposits', request, { signal });
    return toDeposit(data, request);
  } catch (error) {
    throw toDepositError(error);
  }
}
