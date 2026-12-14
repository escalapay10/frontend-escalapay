import { describe, expect, it } from 'vitest';
import { parseAmountInput } from './amount';

describe('parseAmountInput', () => {
  it('normaliza a punto decimal y dos decimales', () => {
    expect(parseAmountInput('100')).toEqual({ ok: true, amount: '100.00' });
    expect(parseAmountInput('100,5')).toEqual({ ok: true, amount: '100.50' });
    expect(parseAmountInput('1500,50')).toEqual({ ok: true, amount: '1500.50' });
    expect(parseAmountInput('  7.25 ')).toEqual({ ok: true, amount: '7.25' });
    expect(parseAmountInput('007')).toEqual({ ok: true, amount: '7.00' });
  });

  it('pide un monto si está vacío', () => {
    expect(parseAmountInput('')).toEqual({ ok: false, message: 'Ingresá un monto.' });
    expect(parseAmountInput('   ')).toMatchObject({ ok: false });
  });

  it('rechaza separadores de miles, más de 2 decimales y texto', () => {
    for (const text of ['1.500,50', '1,500.50', '1.234', '12a', '-5', '1e3', '100,', ',5']) {
      expect(parseAmountInput(text), text).toMatchObject({ ok: false });
    }
  });

  it('rechaza el cero', () => {
    expect(parseAmountInput('0')).toEqual({
      ok: false,
      message: 'El monto tiene que ser mayor a cero.',
    });
    expect(parseAmountInput('0,00')).toMatchObject({ ok: false });
  });

  it('rechaza más de 16 dígitos enteros', () => {
    expect(parseAmountInput('1'.repeat(17))).toMatchObject({ ok: false });
    expect(parseAmountInput('1'.repeat(16))).toMatchObject({ ok: true });
  });
});
