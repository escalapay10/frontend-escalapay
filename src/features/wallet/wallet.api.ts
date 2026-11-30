import axios from 'axios';
import { apiClient, getToken } from '../../lib/apiClient';
import { env } from '../../lib/env';
import type { WalletBalancesResponse } from '../../types';
import { mockGetBalances } from './mocks/wallet.mock';
import { WALLET_ERROR_MESSAGES, WalletError } from './walletError';

/** Traduce cualquier falla de axios a un WalletError (la cancelación se deja pasar tal cual). */
export function toWalletError(error: unknown): unknown {
  if (error instanceof WalletError || axios.isCancel(error)) return error;

  if (axios.isAxiosError(error)) {
    // Sin respuesta (red caída, CORS) o error del servidor: no se pudieron obtener los saldos.
    if (!error.response || error.response.status >= 500) {
      return new WalletError('NETWORK_ERROR', WALLET_ERROR_MESSAGES.NETWORK_ERROR);
    }
    // El 401 ya cierra la sesión desde el interceptor de apiClient.
    if (error.response.status === 401) {
      return new WalletError('UNAUTHORIZED', WALLET_ERROR_MESSAGES.UNAUTHORIZED);
    }
  }
  return new WalletError('UNKNOWN', WALLET_ERROR_MESSAGES.UNKNOWN);
}

/**
 * GET /api/wallet/balances. El usuario se identifica por el token (Authorization: Bearer),
 * nunca se envía un walletId desde el front.
 */
export async function getBalances(signal?: AbortSignal): Promise<WalletBalancesResponse> {
  if (env.useMocks) return mockGetBalances(getToken());
  try {
    const { data } = await apiClient.get<WalletBalancesResponse>('/wallet/balances', { signal });
    return data;
  } catch (error) {
    throw toWalletError(error);
  }
}
