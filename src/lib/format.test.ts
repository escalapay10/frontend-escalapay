import { describe, expect, it } from 'vitest';
import { formatAmount, formatDate, formatExchangeRate, formatMoney, formatRate } from './format';

describe('formatAmount', () => {
  it('formatea solo el número, con dos decimales y separadores es-AR', () => {
    expect(formatAmount(1500.5)).toBe('1.500,50');
    expect(formatAmount(0.5)).toBe('0,50');
  });

  it('no lleva símbolo ni código de moneda', () => {
    expect(formatAmount(1000)).not.toMatch(/[A-Za-z$€]/);
  });

  it('acepta montos como string, tal como llegan de la API', () => {
    expect(formatAmount('1500.50')).toBe('1.500,50');
    expect(formatAmount('1200.50000000')).toBe('1.200,50');
  });

  it('no pierde precisión en montos que un number no puede representar', () => {
    expect(formatAmount('9007199254740993.00')).toBe('9.007.199.254.740.993,00');
  });

  it('muestra un guion ante un monto vacío o no numérico', () => {
    expect(formatAmount('')).toBe('—');
    expect(formatAmount('abc')).toBe('—');
  });

  it('maneja montos negativos', () => {
    const formatted = formatAmount(-20);
    expect(formatted).toContain('20,00');
    expect(formatted.startsWith('-')).toBe(true);
  });
});

describe('formatMoney', () => {
  it('formatea USD con dos decimales y separadores es-AR', () => {
    expect(formatMoney(1500.5, 'USD')).toContain('1.500,50');
  });

  it('formatea ARS y EUR', () => {
    expect(formatMoney(1000, 'ARS')).toContain('1.000,00');
    expect(formatMoney(0.5, 'EUR')).toContain('0,50');
  });

  it('acepta montos como string, tal como llegan de la API', () => {
    expect(formatMoney('1500.50', 'USD')).toContain('1.500,50');
    expect(formatMoney('0.5', 'EUR')).toContain('0,50');
  });

  it('no pierde precisión en montos que un number no puede representar', () => {
    expect(formatMoney('9007199254740993.00', 'USD')).toContain('9.007.199.254.740.993,00');
  });

  it('con { code: true } muestra el código de las tres monedas por igual', () => {
    // \s: Intl separa con un espacio duro (U+00A0)
    expect(formatMoney('1000', 'USD', { code: true })).toMatch(/^USD\s1\.000,00$/);
    expect(formatMoney('1000', 'EUR', { code: true })).toMatch(/^EUR\s1\.000,00$/);
    expect(formatMoney('1050000.50', 'ARS', { code: true })).toMatch(/^ARS\s1\.050\.000,50$/);
  });

  it('con { code: true } separa con un espacio normal, para poder cortar entre el código y el número', () => {
    expect(formatMoney('8000000', 'ARS', { code: true })).toBe('ARS 8.000.000,00');
    expect(formatMoney('5000', 'USD', { code: true })).not.toContain('\u00a0');
  });

  it('sin la opción sigue mostrando el símbolo local (el resto de la app no cambia)', () => {
    expect(formatMoney('1000', 'USD')).toBe('US$\u00a01.000,00');
    expect(formatMoney('1000', 'USD')).toMatch(/^US\$\s1\.000,00$/);
    expect(formatMoney('1000', 'ARS')).toMatch(/^\$\s1\.000,00$/);
  });

  it('muestra un guion ante un monto vacío o no numérico', () => {
    expect(formatMoney('', 'USD')).toBe('—');
    expect(formatMoney('abc', 'USD')).toBe('—');
  });

  it('maneja montos negativos (operaciones reversas)', () => {
    const formatted = formatMoney(-20, 'USD');
    expect(formatted).toContain('20,00');
    expect(formatted.startsWith('-')).toBe(true);
  });

  // Montos como string, como los manda el back (NUMERIC de PostgreSQL)
  it('acepta montos como string con muchos decimales', () => {
    expect(formatMoney('1200.50000000', 'USD')).toContain('1.200,50');
    expect(formatMoney('800000.00000000', 'ARS')).toContain('800.000,00');
  });
});

describe('formatDate', () => {
  it('formatea una fecha ISO en formato largo', () => {
    expect(formatDate('2026-11-25T12:00:00Z')).toContain('2026');
    expect(formatDate('2026-11-25T12:00:00Z')).toContain('nov');
  });

  it('incluye la hora cuando se pide', () => {
    expect(formatDate('2026-11-25T12:00:00Z', { withTime: true })).toMatch(/\d{1,2}:\d{2}/);
  });

  it('devuelve un guion ante fechas inválidas', () => {
    expect(formatDate('no-es-una-fecha')).toBe('—');
  });
});

describe('formatRate', () => {
  it('muestra la tasa con 4 decimales por defecto', () => {
    expect(formatRate(1.23456)).toBe('1,2346');
    expect(formatRate(1.5, 2)).toBe('1,50');
  });
});

describe('formatExchangeRate', () => {
  it('muestra hasta 6 cifras significativas, sin ceros de relleno', () => {
    expect(formatExchangeRate(0.92)).toBe('0,92');
    expect(formatExchangeRate(0.000952)).toBe('0,000952');
    expect(formatExchangeRate(1141.5)).toBe('1.141,5');
  });

  it('acepta la tasa como string (respuesta de la compra)', () => {
    expect(formatExchangeRate('0.9')).toBe('0,9');
  });

  it('un valor que no es número se muestra como "—"', () => {
    expect(formatExchangeRate('abc')).toBe('—');
  });
});
