import type { Balance, Currency, Money, WalletBalancesResponse } from '../../types';

/**
 * ViewModel de los saldos: lo que la pantalla necesita, ya ordenado y completo.
 * La UI consume esto y nunca la respuesta cruda del backend.
 */
export interface BalanceViewModel {
  code: Currency;
  name: string;
  amount: Money;
  isZero: boolean;
}

export interface BalancesViewModel {
  walletId: string;
  balances: BalanceViewModel[];
  /** true si al menos una moneda tiene fondos (tres saldos en 0.00 NO es "sin datos") */
  hasFunds: boolean;
}

/** Orden fijo de las monedas en pantalla, y nombres por defecto si el backend no los manda. */
const CURRENCIES: ReadonlyArray<{ code: Currency; name: string }> = [
  { code: 'USD', name: 'Dólar estadounidense' },
  { code: 'EUR', name: 'Euro' },
  { code: 'ARS', name: 'Peso argentino' },
];

/**
 * ¿El monto es cero? Se evalúa sobre el texto, sin convertir a Number:
 * con dinero no se hacen cuentas en coma flotante.
 */
export function isZeroAmount(amount: Money): boolean {
  return /^0*(\.0*)?$/.test(amount.trim().replace(/^[-+]/, ''));
}

export function toBalancesViewModel(response: WalletBalancesResponse): BalancesViewModel {
  const byCode = new Map<string, Balance>((response.balances ?? []).map((b) => [b.code, b]));

  const balances = CURRENCIES.map(({ code, name }): BalanceViewModel => {
    const balance = byCode.get(code);
    const amount = balance?.amount ?? '0.00';
    return { code, name: balance?.name ?? name, amount, isZero: isZeroAmount(amount) };
  });

  return {
    walletId: response.walletId,
    balances,
    hasFunds: balances.some((balance) => !balance.isZero),
  };
}
