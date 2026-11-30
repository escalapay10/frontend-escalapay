import type { Money, WalletBalancesResponse } from '../../../types';
import { WALLET_ERROR_MESSAGES, WalletError } from '../walletError';

/**
 * Backend simulado de la billetera (solo se usa con VITE_USE_MOCKS=true).
 *
 * Muestra la lógica de saldos tal como se verá con el backend real:
 * - el usuario DEMO (el de features/auth/mocks/auth.mock.ts) tiene USD 1000.00;
 * - cualquier cuenta nueva arranca con todo en 0.00 (el depósito inicial es del Sprint 2).
 */

/** Token que devuelve el mock de auth para el usuario demo. */
const DEMO_USER_TOKEN = 'mock-token-mock-user-1';
const LATENCY_MS = 400;

function wait(ms = LATENCY_MS): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function buildResponse(usd: Money): WalletBalancesResponse {
  return {
    walletId: 'mock-wallet',
    balances: [
      { code: 'ARS', name: 'Peso argentino', symbol: '$', amount: '0.00' },
      { code: 'EUR', name: 'Euro', symbol: '€', amount: '0.00' },
      { code: 'USD', name: 'Dólar estadounidense', symbol: '$', amount: usd },
    ],
  };
}

/** Equivale a GET /api/wallet/balances: el usuario se identifica por el token. */
export async function mockGetBalances(token: string | null): Promise<WalletBalancesResponse> {
  await wait();
  if (!token) {
    throw new WalletError('UNAUTHORIZED', WALLET_ERROR_MESSAGES.UNAUTHORIZED);
  }
  return buildResponse(token === DEMO_USER_TOKEN ? '1000.00' : '0.00');
}
