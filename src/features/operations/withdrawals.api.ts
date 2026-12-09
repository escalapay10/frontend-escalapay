import { apiClient, getToken } from '../../lib/apiClient';
import { env } from '../../lib/env';
import type { Withdrawal, WithdrawalRequest } from '../../types';
import { mockCreateWithdrawal } from './mocks/withdrawals.mock';
import { toOperationError } from './operationError';

/**
 * POST /api/withdrawals. El usuario se identifica por el token (no se envía userId ni walletId).
 * Responde 201 (operación nueva) o 200 (misma clave de idempotencia y mismos datos: devuelve la
 * operación original sin descontar otra vez); para la UI ambos son éxito.
 */
export async function createWithdrawal(
  request: WithdrawalRequest,
  signal?: AbortSignal,
): Promise<Withdrawal> {
  if (env.useMocks) return mockCreateWithdrawal(getToken(), request);
  try {
    const { data } = await apiClient.post<Withdrawal>('/withdrawals', request, { signal });
    return data;
  } catch (error) {
    throw toOperationError(error);
  }
}
