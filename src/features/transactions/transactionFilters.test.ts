import { describe, expect, it } from 'vitest';
import {
  EMPTY_FILTERS,
  PAGE_SIZE,
  hasActiveFilters,
  isRangeInvalid,
  pageNumbers,
  resultsRange,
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

describe('pageNumbers', () => {
  it('con pocas páginas las muestra todas', () => {
    expect(pageNumbers(1, 3)).toEqual([1, 2, 3]);
    expect(pageNumbers(2, 4)).toEqual([1, 2, 3, 4]);
  });

  it('con una sola página muestra solo el 1', () => {
    expect(pageNumbers(1, 1)).toEqual([1]);
  });

  it('con muchas páginas, estando al principio: las primeras, un hueco y la última', () => {
    expect(pageNumbers(1, 100)).toEqual([1, 2, 'gap', 100]);
  });

  it('en el medio: primera, hueco, vecinas de la actual, hueco y última', () => {
    expect(pageNumbers(5, 100)).toEqual([1, 'gap', 4, 5, 6, 'gap', 100]);
  });

  it('al final: la primera, un hueco y las últimas', () => {
    expect(pageNumbers(100, 100)).toEqual([1, 'gap', 99, 100]);
  });

  it('un hueco de una sola página muestra ese número en vez de "…"', () => {
    // sin la regla del número suelto sería [1, 'gap', 3, 4, 5, ...]
    expect(pageNumbers(4, 10)).toEqual([1, 2, 3, 4, 5, 'gap', 10]);
  });

  it('la página actual siempre está en la lista y no hay números repetidos', () => {
    for (const total of [1, 2, 3, 7, 50]) {
      for (let page = 1; page <= total; page += 1) {
        const numbers = pageNumbers(page, total).filter((item) => item !== 'gap');
        expect(numbers).toContain(page);
        expect(new Set(numbers).size).toBe(numbers.length);
      }
    }
  });
});

describe('resultsRange', () => {
  it('primera página: del 1 al límite', () => {
    expect(resultsRange(1, 10, 25)).toEqual({ from: 1, to: 10 });
  });

  it('página del medio', () => {
    expect(resultsRange(2, 10, 25)).toEqual({ from: 11, to: 20 });
  });

  it('la última página puede estar incompleta: termina en el total', () => {
    expect(resultsRange(3, 10, 25)).toEqual({ from: 21, to: 25 });
  });

  it('una última página justa termina en el total, no pasa de él', () => {
    expect(resultsRange(2, 10, 20)).toEqual({ from: 11, to: 20 });
  });
});
