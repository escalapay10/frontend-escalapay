import { describe, expect, it } from 'vitest';
import { formatPointDate, formatVariation } from './rateFormat';

describe('formatPointDate', () => {
  it('lee la fecha en UTC: el 1 de diciembre no se corre al 30 de noviembre', () => {
    expect(formatPointDate('2026-12-01')).toBe('1 dic');
  });
});

describe('formatVariation', () => {
  it('agrega signo, coma decimal y %', () => {
    expect(formatVariation(0.67)).toBe('+0,67 %');
    expect(formatVariation(-1.09)).toBe('-1,09 %');
    expect(formatVariation(0)).toBe('0,00 %');
  });
});
