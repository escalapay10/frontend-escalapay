import axios from 'axios';

export type OperationErrorCode =
  | 'VALIDATION_ERROR'
  | 'WITHDRAWAL_BELOW_MINIMUM'
  | 'INSUFFICIENT_FUNDS'
  | 'IDEMPOTENCY_CONFLICT'
  | 'UNAUTHORIZED'
  | 'NETWORK_ERROR'
  | 'UNKNOWN';

/** Error de una operación ya normalizado: la UI solo mira `code` y `message`. */
export class OperationError extends Error {
  readonly code: OperationErrorCode;

  constructor(code: OperationErrorCode, message: string) {
    super(message);
    this.name = 'OperationError';
    this.code = code;
  }
}

/** Mensajes en español, independientes del texto que mande el backend (se decide por `code`). */
export const OPERATION_ERROR_MESSAGES: Record<OperationErrorCode, string> = {
  VALIDATION_ERROR: 'Revisá los datos del retiro: la moneda o el monto no son válidos.',
  WITHDRAWAL_BELOW_MINIMUM: 'El monto es menor al mínimo que se puede retirar en esa moneda.',
  INSUFFICIENT_FUNDS: 'Tu saldo disponible no alcanza para este retiro.',
  IDEMPOTENCY_CONFLICT:
    'Esta solicitud ya se había enviado con otros datos. Volvé a intentar el retiro.',
  UNAUTHORIZED: 'Tu sesión expiró. Iniciá sesión nuevamente.',
  NETWORK_ERROR:
    'No pudimos confirmar si el retiro se realizó. Si volvés a intentar con los mismos datos, no se descuenta dos veces. Si vas a cambiar el monto, revisá primero tu saldo.',
  UNKNOWN: 'Ocurrió un error inesperado al realizar el retiro.',
};

/** Códigos que el backend informa y que la UI sabe interpretar (contrato de retiro). */
const BACKEND_CODES: ReadonlySet<string> = new Set([
  'VALIDATION_ERROR',
  'WITHDRAWAL_BELOW_MINIMUM',
  'INSUFFICIENT_FUNDS',
  'IDEMPOTENCY_CONFLICT',
]);

/** Traduce cualquier falla de axios a un OperationError (la cancelación se deja pasar tal cual). */
export function toOperationError(error: unknown): unknown {
  if (error instanceof OperationError || axios.isCancel(error)) return error;

  if (axios.isAxiosError(error)) {
    // Sin respuesta (red caída) o error del servidor: NO sabemos si la operación se hizo.
    if (!error.response || error.response.status >= 500) {
      return new OperationError('NETWORK_ERROR', OPERATION_ERROR_MESSAGES.NETWORK_ERROR);
    }
    // El 401 ya cierra la sesión desde el interceptor de apiClient.
    if (error.response.status === 401) {
      return new OperationError('UNAUTHORIZED', OPERATION_ERROR_MESSAGES.UNAUTHORIZED);
    }
    const code = (error.response.data as { code?: unknown } | undefined)?.code;
    if (typeof code === 'string' && BACKEND_CODES.has(code)) {
      return new OperationError(
        code as OperationErrorCode,
        OPERATION_ERROR_MESSAGES[code as OperationErrorCode],
      );
    }
  }
  return new OperationError('UNKNOWN', OPERATION_ERROR_MESSAGES.UNKNOWN);
}

/**
 * ¿No sabemos si la operación se ejecutó? (sin respuesta o error 5xx). Solo en ese caso hay
 * que CONSERVAR la clave de idempotencia para reintentar; con cualquier otra respuesta
 * definitiva, el próximo intento usa una clave nueva.
 */
export function isOutcomeUnknown(error: unknown): boolean {
  return error instanceof OperationError && error.code === 'NETWORK_ERROR';
}
