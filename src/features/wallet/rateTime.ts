/** Cada cuánto se recalcula el "hace X min" mientras la pantalla está abierta. */
export const AGO_REFRESH_MS = 60_000;

/** Minutos enteros que pasaron entre `respondedAt` (ISO del back) y `now` (ms). */
export function minutesAgo(respondedAt: string, now: number): number {
  const diffMs = now - new Date(respondedAt).getTime();
  return Math.floor(diffMs / 1000 / 60);
}

/**
 * Texto "consultado hace X min". Si la fecha es inválida (NaN) muestra un texto neutro
 * en vez de "hace NaN min". Un valor negativo (el reloj del usuario atrasado respecto
 * del servidor) se muestra como "hace instantes".
 */
export function agoText(respondedAt: string, now: number): string {
  const minutes = minutesAgo(respondedAt, now);
  if (Number.isNaN(minutes)) return 'sin fecha de consulta';
  if (minutes < 1) return 'consultado hace instantes';
  return `consultado hace ${minutes} min`;
}
