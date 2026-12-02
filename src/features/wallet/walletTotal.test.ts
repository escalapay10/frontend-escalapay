import { describe, expect, it } from 'vitest';
import { centsToAmount, estimateTotal, toCents } from './walletTotal';

describe('toCents / centsToAmount', () => {
  it('pasa montos string a centavos enteros sin usar float', () => {
    expect(toCents('1240.50')).toBe(124050n);
    expect(toCents('0.10')).toBe(10n);
    expect(toCents('5')).toBe(500n);
    expect(toCents('5.5')).toBe(550n);
  });

  it('rechaza montos inválidos o negativos', () => {
    expect(toCents('')).toBeNull();
    expect(toCents('abc')).toBeNull();
    expect(toCents('-10.00')).toBeNull();
    expect(toCents('1,50')).toBeNull();
  });

  it('vuelve a texto con siempre 2 decimales', () => {
    expect(centsToAmount(124050n)).toBe('1240.50');
    expect(centsToAmount(5n)).toBe('0.05');
    expect(centsToAmount(0n)).toBe('0.00');
  });
});

describe('estimateTotal', () => {
  const balances = [
    { code: 'USD' as const, amount: '250.00' },
    { code: 'EUR' as const, amount: '1240.50' },
    { code: 'ARS' as const, amount: '82500.00' },
  ];
  const rates = { USD: 1275, EUR: 1392.5 };

  it('en pesos: 82500 + 250×1275 + 1240,50×1392,5 = 2.128.646,25', () => {
    expect(estimateTotal(balances, rates, 'ARS')).toBe('2128646.25');
  });

  it('en dólares: el total en pesos dividido por 1275', () => {
    expect(estimateTotal(balances, rates, 'USD')).toBe('1669.53');
  });

  it('en euros: el total en pesos dividido por 1392,5', () => {
    expect(estimateTotal(balances, rates, 'EUR')).toBe('1528.65');
  });

  it('no arrastra el error de coma flotante (0.1 + 0.2)', () => {
    const result = estimateTotal(
      [
        { code: 'USD', amount: '0.10' },
        { code: 'ARS', amount: '0.20' },
      ],
      { USD: 1 },
      'ARS',
    );
    expect(result).toBe('0.30');
  });

  it('devuelve null si un saldo con fondos no tiene tasa', () => {
    expect(estimateTotal(balances, { USD: 1275 }, 'ARS')).toBeNull();
  });

  it('un saldo en cero no necesita tasa', () => {
    const result = estimateTotal(
      [
        { code: 'USD', amount: '0.00' },
        { code: 'EUR', amount: '0.00' },
        { code: 'ARS', amount: '1000.00' },
      ],
      {},
      'ARS',
    );
    expect(result).toBe('1000.00');
  });

  it('para expresar el total en USD o EUR hace falta la tasa de esa moneda', () => {
    const onlyPesos = [{ code: 'ARS' as const, amount: '1000.00' }];
    expect(estimateTotal(onlyPesos, {}, 'USD')).toBeNull();
    expect(estimateTotal(onlyPesos, { USD: 1000 }, 'USD')).toBe('1.00');
  });

  it('devuelve null con tasas inválidas o montos inválidos', () => {
    expect(estimateTotal(balances, { USD: 0, EUR: 1392.5 }, 'ARS')).toBeNull();
    expect(estimateTotal(balances, { USD: Number.NaN, EUR: 1392.5 }, 'ARS')).toBeNull();
    expect(estimateTotal([{ code: 'ARS', amount: 'abc' }], {}, 'ARS')).toBeNull();
  });
});
