import { describe, expect, it } from 'vitest';
import {
  formatPairRate,
  formatPointDate,
  formatVariation,
  percentChange,
  variationColor,
} from './rateFormat';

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

describe('percentChange', () => {
  it('calcula el cambio en % y lo redondea a 2 decimales', () => {
    expect(percentChange(100, 102.5)).toBe(2.5);
    expect(percentChange(0.91694, 0.92423)).toBe(0.8);
    expect(percentChange(0.92423, 0.92307)).toBe(-0.13);
  });

  it('si no cambió da 0, y si la tasa anterior es 0 devuelve null (no divide por cero)', () => {
    expect(percentChange(5, 5)).toBe(0);
    expect(percentChange(0, 5)).toBeNull();
  });
});

describe('variationColor', () => {
  it('verde si sube, rojo si baja y gris si no cambió', () => {
    expect(variationColor(1.2)).toBe('text-success');
    expect(variationColor(-1.2)).toBe('text-danger');
    expect(variationColor(0)).toBe('text-muted');
  });
});

describe('formatPairRate', () => {
  it('deja las tasas normales con 4 decimales', () => {
    expect(formatPairRate(1275.25)).toBe('1.275,2500');
    expect(formatPairRate(0.92307)).toBe('0,9231');
  });

  it('agrega decimales cuando la tasa es chica (ARS → USD)', () => {
    expect(formatPairRate(0.00078)).toBe('0,000780');
    expect(formatPairRate(0.000784)).toBe('0,000784');
  });

  it('devuelve "—" si la tasa no es un número positivo', () => {
    expect(formatPairRate(0)).toBe('—');
    expect(formatPairRate(-1)).toBe('—');
    expect(formatPairRate(Number.NaN)).toBe('—');
    expect(formatPairRate(Number.POSITIVE_INFINITY)).toBe('—');
  });
});
