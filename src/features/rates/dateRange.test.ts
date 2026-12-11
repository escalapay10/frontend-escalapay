import { describe, expect, it } from 'vitest';
import { lastDaysRange, oneYearAgo, toUtcDateString, validateCustomRange } from './dateRange';

const NOW = new Date('2026-12-07T15:00:00Z');

describe('lastDaysRange', () => {
  it('7, 30 y 90 días incluyen hoy (restan días - 1)', () => {
    expect(lastDaysRange(7, NOW)).toEqual({ startDate: '2026-12-01', endDate: '2026-12-07' });
    expect(lastDaysRange(30, NOW)).toEqual({ startDate: '2026-11-08', endDate: '2026-12-07' });
    expect(lastDaysRange(90, NOW)).toEqual({ startDate: '2026-09-09', endDate: '2026-12-07' });
  });

  it('usa la fecha UTC aunque en Argentina todavía sea el día anterior', () => {
    // 01:00 UTC del 7/12 = 22:00 del 6/12 en Buenos Aires
    const nightInArgentina = new Date('2026-12-07T01:00:00Z');
    expect(lastDaysRange(7, nightInArgentina).endDate).toBe('2026-12-07');
  });

  it('cruza el cambio de año', () => {
    const now = new Date('2026-01-03T12:00:00Z');
    expect(lastDaysRange(7, now)).toEqual({ startDate: '2025-12-28', endDate: '2026-01-03' });
  });
});

describe('oneYearAgo', () => {
  it('devuelve el mismo día del año anterior', () => {
    expect(oneYearAgo(NOW)).toBe('2025-12-07');
  });

  it('29 de febrero pasa a 28 de febrero', () => {
    expect(oneYearAgo(new Date('2028-02-29T10:00:00Z'))).toBe('2027-02-28');
  });
});

describe('validateCustomRange', () => {
  it('acepta un rango válido', () => {
    expect(validateCustomRange({ startDate: '2026-11-01', endDate: '2026-12-07' }, NOW)).toBeNull();
  });

  it('acepta exactamente un año atrás', () => {
    expect(validateCustomRange({ startDate: '2025-12-07', endDate: '2026-12-07' }, NOW)).toBeNull();
  });

  it('rechaza fechas vacías o mal escritas', () => {
    expect(validateCustomRange({ startDate: '', endDate: '2026-12-07' }, NOW)).toMatch(/Elegí/);
  });

  it('rechaza una fecha final futura', () => {
    expect(validateCustomRange({ startDate: '2026-12-01', endDate: '2026-12-08' }, NOW)).toMatch(
      /posterior a hoy/,
    );
  });

  it('rechaza un inicio posterior al final', () => {
    expect(validateCustomRange({ startDate: '2026-12-05', endDate: '2026-12-01' }, NOW)).toMatch(
      /inicial/,
    );
  });

  it('rechaza más de un año atrás', () => {
    expect(validateCustomRange({ startDate: '2025-12-06', endDate: '2026-12-07' }, NOW)).toMatch(
      /un año/,
    );
  });
});

describe('toUtcDateString', () => {
  it('formatea como YYYY-MM-DD', () => {
    expect(toUtcDateString(new Date('2026-03-05T23:59:59Z'))).toBe('2026-03-05');
  });
});
