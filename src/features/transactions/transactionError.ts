export type TransactionErrorCode =
  'VALIDATION_ERROR' | 'UNAUTHORIZED' | 'NETWORK_ERROR' | 'UNKNOWN';

/** Error de Movimientos ya normalizado: la UI solo mira `code` y `message`. */
export class TransactionError extends Error {
  readonly code: TransactionErrorCode;

  constructor(code: TransactionErrorCode, message: string) {
    super(message);
    this.name = 'TransactionError';
    this.code = code;
  }
}

/** Mensajes en español, independientes del texto que mande el backend. */
export const TRANSACTION_ERROR_MESSAGES: Record<TransactionErrorCode, string> = {
  VALIDATION_ERROR: 'Los filtros elegidos no son válidos. Revisá las fechas e intentá de nuevo.',
  UNAUTHORIZED: 'Tu sesión expiró. Iniciá sesión nuevamente.',
  NETWORK_ERROR: 'No pudimos cargar tus movimientos. Intentá nuevamente en unos minutos.',
  UNKNOWN: 'Ocurrió un error inesperado al cargar tus movimientos.',
};
