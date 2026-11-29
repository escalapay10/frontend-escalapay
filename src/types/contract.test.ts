import { describe, expect, it } from 'vitest';
import { formatMoney } from '../lib/format';
import type { WalletBalancesResponse } from './index';

/**
 * Contrato de GET /api/wallet/balances (ejemplo confirmado por el backend).
 * El fixture está tipado: si el tipo y el contrato se desalinean, falla la compilación.
 */
const response: WalletBalancesResponse = {
  walletId: 'uuid',
  balances: [
    { code: 'ARS', name: 'Peso argentino', symbol: '$', amount: '0.00' },
    { code: 'EUR', name: 'Euro', symbol: '€', amount: '0.00' },
    { code: 'USD', name: 'Dólar estadounidense', symbol: '$', amount: '0.00' },
  ],
};

describe('contrato de balances', () => {
  it('trae un saldo por moneda (USD, EUR y ARS), también en cero', () => {
    expect(response.balances.map((balance) => balance.code)).toEqual(['ARS', 'EUR', 'USD']);
    expect(response.balances.every((balance) => balance.amount === '0.00')).toBe(true);
  });

  it('formatMoney distingue USD de ARS aunque ambos traigan el símbolo "$"', () => {
    const [ars, , usd] = response.balances.map((balance) =>
      formatMoney(balance.amount, balance.code),
    );
    expect(ars).toContain('0,00');
    expect(usd).toContain('US$');
    expect(ars).not.toBe(usd);
  });
});
