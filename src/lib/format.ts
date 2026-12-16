import type { Currency, Money } from '../types';

/**
 * Formateo compartido de monedas y fechas (regla de convivencia #4:
 * no duplicar estas funciones en features; si falta algo, agregarlo acá).
 * Todo con Intl (es-AR por defecto) para que USD/EUR/ARS se vean igual en toda la app.
 */

/**
 * Acepta string (como llega de la API) o number. Intl formatea el string tal cual,
 * sin pasarlo por un float, así no se pierde precisión en montos grandes.
 * Un valor que no es numérico se muestra como "—" en lugar de "NaN".
 */
export interface FormatMoneyOptions {
  /**
   * true: muestra el código de la moneda (USD, EUR, ARS) en lugar del símbolo local de es-AR
   * (US$, EUR, $). Lo usa el dashboard para que las tres monedas se vean igual. Además separa el
   * código del número con un espacio normal (Intl usa uno duro, U+00A0, que no deja cortar): así,
   * si el monto no entra, corta entre "ARS" y el número y nunca dentro del número
   * ("USD 5.00" / "0,00" se leería como cinco dólares). Sin esta opción el resultado no cambia.
   */
  code?: boolean;
}

export function formatMoney(
  amount: Money | number,
  currency: Currency,
  options: FormatMoneyOptions = {},
): string {
  const value = typeof amount === 'string' ? amount.trim() : amount;
  if (value === '' || Number.isNaN(Number(value))) return '—';

  const formatted = new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency,
    currencyDisplay: options.code ? 'code' : 'symbol',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(
    // Los navegadores actuales aceptan un string decimal (Intl.NumberFormat v3); los tipos
    // de TypeScript de esta versión todavía no lo reflejan, de ahí el cast.
    value as unknown as number,
  );
  return options.code ? formatted.replace(/\u00a0/g, ' ') : formatted;
}

/**
 * Igual que formatMoney pero SIN la moneda: solo el número con 2 decimales (ej. 1.234,50).
 * Es para pantallas que muestran la moneda en otro lugar (una columna aparte, por ejemplo).
 */
export function formatAmount(amount: Money | number): string {
  const value = typeof amount === 'string' ? amount.trim() : amount;
  if (value === '' || Number.isNaN(Number(value))) return '—';

  return new Intl.NumberFormat('es-AR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value as unknown as number);
}

export function formatDate(
  value: string | number | Date,
  options?: { withTime?: boolean },
): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('es-AR', {
    dateStyle: 'medium',
    ...(options?.withTime ? { timeStyle: 'short' as const } : {}),
  }).format(date);
}

/** Tasa de cambio sin símbolo de moneda (ej. 1.234,5678) */
export function formatRate(rate: number, decimals = 4): string {
  return new Intl.NumberFormat('es-AR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(rate);
}

/**
 * Tasa de una cotización, con hasta 6 cifras significativas: se lee bien tanto
 * 0,92 (USD→EUR) como 0,000913 (ARS→USD) o 1.087,12 (EUR→ARS).
 * Acepta number (cotización) o string (respuesta de la compra).
 */
export function formatExchangeRate(rate: number | string): string {
  const value = typeof rate === 'string' ? Number(rate) : rate;
  if (!Number.isFinite(value)) return '—';
  return new Intl.NumberFormat('es-AR', { maximumSignificantDigits: 6 }).format(value);
}
