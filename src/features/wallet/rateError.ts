export type RateErrorCode =
  'FX_PROVIDERS_UNAVAILABLE' | 'VALIDATION_ERROR' | 'UNAUTHORIZED' | 'NETWORK_ERROR' | 'UNKNOWN';

/** Error de la tasa de cambio ya normalizado: la UI solo mira `code` y `message`. */
export class RateError extends Error {
  readonly code: RateErrorCode;

  constructor(code: RateErrorCode, message: string) {
    super(message);
    this.name = 'RateError';
    this.code = code;
  }
}

/** Mensajes en español, independientes del texto que mande el backend. */
export const RATE_ERROR_MESSAGES: Record<RateErrorCode, string> = {
  FX_PROVIDERS_UNAVAILABLE:
    'No pudimos obtener una tasa de cambio confiable en este momento. Intentá nuevamente en unos minutos.',
  VALIDATION_ERROR: 'No pudimos consultar ese par de monedas.',
  UNAUTHORIZED: 'Tu sesión expiró. Iniciá sesión nuevamente.',
  NETWORK_ERROR: 'No pudimos cargar la tasa de cambio. Intentá nuevamente en unos minutos.',
  UNKNOWN: 'Ocurrió un error inesperado al cargar la tasa de cambio.',
};
