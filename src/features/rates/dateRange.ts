/**
 * Fechas para GET /api/rates/history.
 * El contrato pide calcularlas con la fecha UTC (la misma que usa el backend),
 * no con la hora local del navegador.
 */

export type PresetDays = 7 | 30 | 90;

export interface DateRange {
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
}

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const DATE_FORMAT = /^\d{4}-\d{2}-\d{2}$/;

/** Convierte un Date a texto YYYY-MM-DD según UTC. */
export function toUtcDateString(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/**
 * Rango de los últimos `days` días, con hoy incluido.
 * Se resta `days - 1` porque el inicio y el fin cuentan los dos (contrato, punto 4).
 */
export function lastDaysRange(days: PresetDays, now: Date = new Date()): DateRange {
  const start = new Date(now.getTime() - (days - 1) * MS_PER_DAY);
  return { startDate: toUtcDateString(start), endDate: toUtcDateString(now) };
}

/**
 * Primer día permitido: el mismo día un año calendario atrás (UTC).
 * Si hoy es 29 de febrero y el año anterior no lo tiene, devuelve el 28.
 */
export function oneYearAgo(now: Date = new Date()): string {
  const year = now.getUTCFullYear() - 1;
  const month = now.getUTCMonth();
  const lastDayOfMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const day = Math.min(now.getUTCDate(), lastDayOfMonth);
  return toUtcDateString(new Date(Date.UTC(year, month, day)));
}

/**
 * Revisa un rango personalizado antes de pedirlo al backend.
 * Devuelve el mensaje de error o null si el rango es válido.
 * Es solo una ayuda para el usuario: el backend vuelve a validar.
 */
export function validateCustomRange(range: DateRange, now: Date = new Date()): string | null {
  const { startDate, endDate } = range;
  if (!DATE_FORMAT.test(startDate) || !DATE_FORMAT.test(endDate)) {
    return 'Elegí una fecha inicial y una final.';
  }
  const today = toUtcDateString(now);
  if (endDate > today) return 'La fecha final no puede ser posterior a hoy.';
  if (startDate > endDate) return 'La fecha inicial no puede ser posterior a la final.';
  if (startDate < oneYearAgo(now)) return 'Solo se puede consultar hasta un año atrás.';
  return null;
}
