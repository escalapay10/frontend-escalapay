import { describe, expect, it } from 'vitest';
import {
  EMPTY_FILTERS,
  PAGE_SIZE,
  hasActiveFilters,
  isRangeInvalid,
  toTransactionsQuery,
  totalPages,
} from './transactionFilters';

describe('hasActiveFilters', () => {
  it('sin ningún filtro elegido es falso', () => {
    expect(hasActiveFilters(EMPTY_FILTERS)).toBe(false);
  });

  it('con cualquier filtro elegido es verdadero', () => {
    expect(hasActiveFilters({ ...EMPTY_FILTERS, type: 'BUY' })).toBe(true);
    expect(hasActiveFilters({ ...EMPTY_FILTERS, currency: 'ARS' })).toBe(true);
    expect(hasActiveFilters({ ...EMPTY_FILTERS, from: '2026-12-01' })).toBe(true);
    expect(hasActiveFilters({ ...EMPTY_FILTERS, to: '2026-12-31' })).toBe(true);
  });
});

describe('isRangeInvalid', () => {
  it('"desde" posterior a "hasta" es inválido', () => {
    expect(isRangeInvalid({ ...EMPTY_FILTERS, from: '2026-12-10', to: '2026-12-01' })).toBe(true);
  });

  it('"desde" igual o anterior a "hasta" es válido (un solo día es válido)', () => {
    expect(isRangeInvalid({ ...EMPTY_FILTERS, from: '2026-12-01', to: '2026-12-10' })).toBe(false);
    expect(isRangeInvalid({ ...EMPTY_FILTERS, from: '2026-12-10', to: '2026-12-10' })).toBe(false);
  });

  it('con una sola fecha (o ninguna) nunca es inválido', () => {
    expect(isRangeInvalid({ ...EMPTY_FILTERS, from: '2026-12-10' })).toBe(false);
    expect(isRangeInvalid({ ...EMPTY_FILTERS, to: '2026-12-01' })).toBe(false);
    expect(isRangeInvalid(EMPTY_FILTERS)).toBe(false);
  });
});

describe('toTransactionsQuery', () => {
  it('los filtros vacíos pasan a undefined para que no viajen en la URL', () => {
    expect(toTransactionsQuery(EMPTY_FILTERS, 1)).toEqual({
      type: undefined,
      currency: undefined,
      from: undefined,
      to: undefined,
      page: 1,
      limit: PAGE_SIZE,
    });
  });

  it('los filtros elegidos viajan tal cual, con la página y el límite', () => {
    expect(
      toTransactionsQuery(
        { type: 'WITHDRAWAL', currency: 'USD', from: '2026-12-01', to: '2026-12-10' },
        3,
      ),
    ).toEqual({
      type: 'WITHDRAWAL',
      currency: 'USD',
      from: '2026-12-01',
      to: '2026-12-10',
      page: 3,
      limit: PAGE_SIZE,
    });
  });
});

describe('totalPages', () => {
  it('redondea hacia arriba: 25 movimientos de a 10 son 3 páginas', () => {
    expect(totalPages(25, 10)).toBe(3);
  });

  it('una cantidad exacta no suma una página de más', () => {
    expect(totalPages(20, 10)).toBe(2);
  });

  it('con pocos movimientos hay una sola página', () => {
    expect(totalPages(1, 10)).toBe(1);
  });

  it('sin resultados sigue siendo 1 página, nunca 0', () => {
    expect(totalPages(0, 10)).toBe(1);
  });
});
