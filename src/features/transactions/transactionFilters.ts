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
