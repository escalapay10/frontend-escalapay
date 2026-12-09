/**
 * Formatos propios de la pantalla Tasas. Viven en un archivo aparte (y no dentro de los
 * componentes) para que los archivos .tsx exporten solo componentes: así funciona el
 * "fast refresh" de Vite (regla react-refresh/only-export-components del lint).
 */

const pointDateFormat = new Intl.DateTimeFormat('es-AR', {
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC', // "2026-12-01" es medianoche UTC: en hora argentina sería el 30/11
});

/** "2026-12-01" → "1 dic" */
export function formatPointDate(date: string): string {
  return pointDateFormat.format(new Date(`${date}T00:00:00Z`));
}

const variationFormat = new Intl.NumberFormat('es-AR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  signDisplay: 'exceptZero', // +0,67 / -1,09 / 0,00
});

/** 0.67 → "+0,67 %". El porcentaje ya viene calculado por el back. */
export function formatVariation(value: number): string {
  return `${variationFormat.format(value)} %`;
}

/**
 * Cuánto cambió una tasa respecto de otra, en %, redondeado a 2 decimales (como hace el back
 * con el resumen). Devuelve null si la tasa anterior es 0, porque no se puede dividir por cero.
 */
export function percentChange(previous: number, current: number): number | null {
  if (previous === 0) return null;
  return Math.round(((current - previous) / previous) * 10000) / 100;
}

/** Verde si sube, rojo si baja y gris si no cambió. */
export function variationColor(value: number): string {
  if (value > 0) return 'text-success';
  if (value < 0) return 'text-danger';
  return 'text-muted';
}
