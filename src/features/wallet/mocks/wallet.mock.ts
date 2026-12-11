import type { Currency, Money, WalletBalancesResponse } from '../../../types';
import { fromCents, toCents } from '../../../lib/money';
import { WALLET_ERROR_MESSAGES, WalletError } from '../walletError';

/**
 * Backend simulado de la billetera (solo se usa con VITE_USE_MOCKS=true).
 *
 * Muestra la lógica de saldos tal como se verá con el backend real:
 * - el usuario DEMO (el de features/auth/mocks/auth.mock.ts) tiene USD 1000.00;
 * - cualquier cuenta nueva arranca con todo en 0.00 (el depósito inicial es del Sprint 2);
 * - los saldos se guardan en memoria por token: las operaciones simuladas (retiro) los modifican
 *   y se reinician al recargar la página.
 */

/** Token que devuelve el mock de auth para el usuario demo. */
const DEMO_USER_TOKEN = 'mock-token-mock-user-1';
const LATENCY_MS = 400;

function wait(ms = LATENCY_MS): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

type Amounts = Record<Currency, Money>;

/** Saldos simulados por token (en memoria). */
const amountsByToken = new Map<string, Amounts>();

function amountsFor(token: string): Amounts {
  let amounts = amountsByToken.get(token);
  if (!amounts) {
    amounts = { USD: token === DEMO_USER_TOKEN ? '1000.00' : '0.00', EUR: '0.00', ARS: '0.00' };
    amountsByToken.set(token, amounts);
  }
  return amounts;
}

/** Reinicia los saldos simulados (para los tests). */
export function resetMockWallets(): void {
  amountsByToken.clear();
}

/**
 * Descuenta un importe del saldo simulado. Devuelve false (sin tocar nada) si el saldo no alcanza.
 * La aritmética es en centavos enteros: con dinero no se usa coma flotante.
 */
export function mockDebit(token: string, currency: Currency, cents: bigint): boolean {
  const amounts = amountsFor(token);
  const current = toCents(amounts[currency]) ?? 0n;
  if (current < cents) return false;
  amounts[currency] = fromCents(current - cents);
  return true;
}

/** Acredita un importe en el saldo simulado (compra de divisas: moneda de destino). */
export function mockCredit(token: string, currency: Currency, cents: bigint): void {
  const amounts = amountsFor(token);
  const current = toCents(amounts[currency]) ?? 0n;
  amounts[currency] = fromCents(current + cents);
}

function buildResponse(amounts: Amounts): WalletBalancesResponse {
  return {
    walletId: 'mock-wallet',
    balances: [
      { code: 'ARS', name: 'Peso argentino', symbol: '$', amount: amounts.ARS },
      { code: 'EUR', name: 'Euro', symbol: '€', amount: amounts.EUR },
      { code: 'USD', name: 'Dólar estadounidense', symbol: '$', amount: amounts.USD },
    ],
  };
}

/** Equivale a GET /api/wallet/balances: el usuario se identifica por el token. */
export async function mockGetBalances(token: string | null): Promise<WalletBalancesResponse> {
  await wait();
  if (!token) {
    throw new WalletError('UNAUTHORIZED', WALLET_ERROR_MESSAGES.UNAUTHORIZED);
  }
  return buildResponse({ ...amountsFor(token) });
}
