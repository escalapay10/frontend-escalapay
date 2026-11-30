import { describe, expect, it } from 'vitest';
import type { Balance, WalletBalancesResponse } from '../../types';
import { isZeroAmount, toBalancesViewModel } from './balances.viewmodel';

const backendResponse: WalletBalancesResponse = {
  walletId: 'uuid',
  balances: [
    { code: 'ARS', name: 'Peso argentino', symbol: '$', amount: '0.00' },
    { code: 'EUR', name: 'Euro', symbol: '€', amount: '0.00' },
    { code: 'USD', name: 'Dólar estadounidense', symbol: '$', amount: '1000.00' },
  ],
};

describe('toBalancesViewModel', () => {
  it('ordena las monedas siempre USD, EUR, ARS, sin importar cómo lleguen', () => {
    const { balances } = toBalancesViewModel(backendResponse);
    expect(balances.map((balance) => balance.code)).toEqual(['USD', 'EUR', 'ARS']);
  });

  it('conserva los montos como string, tal cual los manda el backend', () => {
    const { balances } = toBalancesViewModel({
      walletId: 'uuid',
      balances: [{ code: 'USD', name: 'Dólar', symbol: '$', amount: '9007199254740993.00' }],
    });
    expect(balances[0].amount).toBe('9007199254740993.00');
  });

  it('con fondos en alguna moneda: hasFunds es true', () => {
    expect(toBalancesViewModel(backendResponse).hasFunds).toBe(true);
  });

  it('tres saldos en 0.00 siguen siendo tres saldos (no es "sin datos") y hasFunds es false', () => {
    const view = toBalancesViewModel({
      walletId: 'uuid',
      balances: backendResponse.balances.map((balance) => ({ ...balance, amount: '0.00' })),
    });
    expect(view.balances).toHaveLength(3);
    expect(view.balances.every((balance) => balance.isZero)).toBe(true);
    expect(view.hasFunds).toBe(false);
  });

  it('completa con 0.00 y nombre por defecto una moneda que el backend no mande', () => {
    const view = toBalancesViewModel({
      walletId: 'uuid',
      balances: [{ code: 'USD', name: 'Dólar', symbol: '$', amount: '5.00' }],
    });
    expect(view.balances.map((balance) => balance.code)).toEqual(['USD', 'EUR', 'ARS']);
    expect(view.balances[1]).toMatchObject({ name: 'Euro', amount: '0.00', isZero: true });
  });

  it('ignora monedas que el front no soporta', () => {
    const unknown = {
      code: 'BRL',
      name: 'Real',
      symbol: 'R$',
      amount: '10.00',
    } as unknown as Balance;
    const view = toBalancesViewModel({ walletId: 'uuid', balances: [unknown] });
    expect(view.balances.map((balance) => balance.code)).toEqual(['USD', 'EUR', 'ARS']);
    expect(view.hasFunds).toBe(false);
  });

  it('si la respuesta no trae la lista, devuelve las tres monedas en cero', () => {
    const broken = { walletId: 'uuid' } as unknown as WalletBalancesResponse;
    const view = toBalancesViewModel(broken);
    expect(view.balances).toHaveLength(3);
    expect(view.hasFunds).toBe(false);
  });
});

describe('isZeroAmount', () => {
  it('detecta el cero sin convertir a Number', () => {
    expect(isZeroAmount('0.00')).toBe(true);
    expect(isZeroAmount('0')).toBe(true);
    expect(isZeroAmount('000.000')).toBe(true);
    expect(isZeroAmount('-0.00')).toBe(true);
  });

  it('no confunde montos chicos con cero', () => {
    expect(isZeroAmount('0.01')).toBe(false);
    expect(isZeroAmount('1000.00')).toBe(false);
    expect(isZeroAmount('0.0000000000000001')).toBe(false);
  });
});
