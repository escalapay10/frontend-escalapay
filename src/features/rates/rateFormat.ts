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
