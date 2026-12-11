import type { Currency, TransactionsQuery, TransactionType } from '../../types';

/** Cuántos movimientos se muestran por página (el backend acepta hasta 100). */
export const PAGE_SIZE = 10;

/**
 * Lo que el usuario eligió en los filtros. Es texto de formulario: "" significa "sin filtro"
 * (la opción "Todos" de un select o un campo de fecha vacío). Las fechas son "YYYY-MM-DD",
 * que es lo que devuelve <input type="date"> y lo que espera el backend.
 */
export interface TransactionFilterValues {
  type: TransactionType | '';
  currency: Currency | '';
  from: string;
  to: string;
}

export const EMPTY_FILTERS: TransactionFilterValues = {
  type: '',
  currency: '',
  from: '',
  to: '',
};

/** Hay algún filtro elegido (para ofrecer "Limpiar filtros" y para distinguir "sin resultados"). */
export function hasActiveFilters(values: TransactionFilterValues): boolean {
  return values.type !== '' || values.currency !== '' || values.from !== '' || values.to !== '';
}

/** "Desde" mayor que "hasta": el backend lo rechazaría con 400, así que ni se envía. */
export function isRangeInvalid(values: TransactionFilterValues): boolean {
  return values.from !== '' && values.to !== '' && values.from > values.to;
}

/**
 * Convierte lo que eligió el usuario en lo que se le pide al backend. Los filtros vacíos pasan
 * a `undefined` para que no viajen en la URL (un "type=" vacío sería un 400).
 * Comparar fechas "YYYY-MM-DD" como texto funciona porque ese formato ordena igual que las fechas.
 */
export function toTransactionsQuery(
  values: TransactionFilterValues,
  page: number,
): TransactionsQuery {
  return {
    type: values.type === '' ? undefined : values.type,
    currency: values.currency === '' ? undefined : values.currency,
    from: values.from === '' ? undefined : values.from,
    to: values.to === '' ? undefined : values.to,
    page,
    limit: PAGE_SIZE,
  };
}

/** El backend no manda la cantidad de páginas: se calcula. Mínimo 1, aunque no haya resultados. */
export function totalPages(total: number, limit: number): number {
  return Math.max(1, Math.ceil(total / limit));
}

/** Un casillero de la fila de números: una página, o un "…" que reemplaza varias. */
export type PageItem = number | 'gap';

/**
 * Qué números de página dibujar. Siempre: la primera, la última, la actual y sus dos vecinas.
 * Entre dos números salteados va un "…" (`'gap'`); si falta uno solo, se muestra ese número
 * (un "…" que esconde una única página no ahorra nada).
 *   pageNumbers(1, 3)   → [1, 2, 3]
 *   pageNumbers(1, 100) → [1, 2, 'gap', 100]
 *   pageNumbers(5, 100) → [1, 'gap', 4, 5, 6, 'gap', 100]
 */
export function pageNumbers(page: number, total: number): PageItem[] {
  const wanted = [1, page - 1, page, page + 1, total]
    .filter((n) => n >= 1 && n <= total)
    // sin repetidos (con page = 1, el "1" aparece dos veces) y después se ordena
    .filter((n, index, all) => all.indexOf(n) === index)
    .sort((a, b) => a - b);

  const items: PageItem[] = [];
  wanted.forEach((n, index) => {
    const previous = wanted[index - 1];
    if (previous !== undefined) {
      if (n - previous === 2) items.push(previous + 1);
      else if (n - previous > 2) items.push('gap');
    }
    items.push(n);
  });
  return items;
}

/**
 * El "Mostrando 11-20 de 25 resultados": del primer al último movimiento de la página actual.
 * La última página puede estar incompleta (por eso el Math.min con el total).
 */
export function resultsRange(
  page: number,
  limit: number,
  total: number,
): { from: number; to: number } {
  return { from: (page - 1) * limit + 1, to: Math.min(page * limit, total) };
}
