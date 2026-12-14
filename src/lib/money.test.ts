import { describe, expect, it } from 'vitest';
import { fromCents, toCents } from './money';

describe('toCents', () => {
  it('convierte montos válidos a centavos enteros', () => {
    expect(toCents('100')).toBe(10000n);
    expect(toCents('100.5')).toBe(10050n);
    expect(toCents('100.05')).toBe(10005n);
    expect(toCents('0.00')).toBe(0n);
    expect(toCents(' 2.00 ')).toBe(200n);
  });

  it('no pierde precisión con montos enormes (lo que un float no puede)', () => {
    expect(toCents('9007199254740993.01')).toBe(900719925474099301n);
  });

  it('devuelve null si no es un monto válido', () => {
    expect(toCents('')).toBeNull();
    expect(toCents('1,5')).toBeNull();
    expect(toCents('1.234')).toBeNull();
    expect(toCents('-5')).toBeNull();
    expect(toCents('abc')).toBeNull();
  });
});

describe('fromCents', () => {
  it('vuelve al formato con dos decimales', () => {
    expect(fromCents(10050n)).toBe('100.50');
    expect(fromCents(5n)).toBe('0.05');
    expect(fromCents(0n)).toBe('0.00');
    expect(fromCents(-250n)).toBe('-2.50');
  });
});
