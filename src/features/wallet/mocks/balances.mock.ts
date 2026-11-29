import type { WalletBalancesResponse } from '../../../types';

// Saldos de mentira para el dashboard (FE-3), con el formato REAL que implementó
// el back en GET /api/wallet/balances: walletId una sola vez arriba de todo, y cada
// saldo con code/name/symbol/amount (amount como string).
// USD 1000.00 es el saldo inicial que pidió el profe para mostrar la lógica de saldos.
// Reemplazar por la llamada real cuando conectemos el endpoint.
export const mockBalances: WalletBalancesResponse = {
  walletId: 'w-001',
  balances: [
    { code: 'USD', name: 'Dólar estadounidense', symbol: '$', amount: '1000.00' },
    { code: 'EUR', name: 'Euro', symbol: '€', amount: '0.00' },
    { code: 'ARS', name: 'Peso argentino', symbol: '$', amount: '0.00' },
  ],
};
