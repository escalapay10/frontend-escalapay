import axios from 'axios';

export type OperationErrorCode =
  // Comunes
  | 'VALIDATION_ERROR'
  | 'INSUFFICIENT_FUNDS'
  | 'IDEMPOTENCY_CONFLICT'
  | 'UNAUTHORIZED'
  | 'NETWORK_ERROR'
  | 'UNKNOWN'
  // Retiro
  | 'WITHDRAWAL_BELOW_MINIMUM'
  // Depósito
  | 'INVALID_AMOUNT'
  | 'DEPOSIT_BELOW_MINIMUM'
  | 'DEPOSIT_ABOVE_MAXIMUM'
  // Cotización (POST /api/quotes)
  | 'SAME_CURRENCY'
  | 'QUOTE_AMOUNT_BELOW_MINIMUM'
  | 'QUOTE_AMOUNT_OUT_OF_RANGE'
  | 'FX_PROVIDERS_UNAVAILABLE'
  // Confirmación de compra (POST /api/transactions)
  | 'INVALID_QUOTE_ID'
  | 'INVALID_IDEMPOTENCY_KEY'
  | 'QUOTE_NOT_FOUND'
  | 'QUOTE_EXPIRED'
  | 'QUOTE_ALREADY_USED'
  | 'WALLET_NOT_FOUND'
  | 'BALANCE_NOT_FOUND';

/** Error de una operación ya normalizado: la UI solo mira `code` y `message`. */
export class OperationError extends Error {
  readonly code: OperationErrorCode;

  constructor(code: OperationErrorCode, message: string) {
    super(message);
    this.name = 'OperationError';
    this.code = code;
  }
}

/**
 * Catálogo de errores de UNA operación. Los mensajes son en español y no dependen del texto
 * que mande el backend: se decide por `code` (acuerdo con Back: `code` es el identificador estable).
 */
interface ErrorCatalog {
  /** Mensajes de los codes que esta operación sabe interpretar, más NETWORK_ERROR, UNAUTHORIZED y UNKNOWN */
  messages: Partial<Record<OperationErrorCode, string>> &
    Record<'NETWORK_ERROR' | 'UNAUTHORIZED' | 'UNKNOWN', string>;
  /**
   * ¿Un 5xx con un code conocido es una respuesta definitiva? En la cotización sí
   * (503 FX_PROVIDERS_UNAVAILABLE: no se tocó ningún saldo). En operaciones que mueven dinero,
   * NO: ante un 5xx no sabemos si se ejecutó, y eso se informa como NETWORK_ERROR.
   */
  trustServerErrorCodes: boolean;
}

function mapError(error: unknown, catalog: ErrorCatalog): unknown {
  if (error instanceof OperationError || axios.isCancel(error)) return error;

  const make = (code: OperationErrorCode) =>
    new OperationError(code, catalog.messages[code] ?? catalog.messages.UNKNOWN);

  if (axios.isAxiosError(error)) {
    const response = error.response;
    const code = (response?.data as { code?: unknown } | undefined)?.code;
    const known = typeof code === 'string' && Object.hasOwn(catalog.messages, code);

    if (response && response.status >= 500 && catalog.trustServerErrorCodes && known) {
      return make(code as OperationErrorCode);
    }
    // Sin respuesta (red caída) o error del servidor: NO sabemos si la operación se hizo.
    if (!response || response.status >= 500) return make('NETWORK_ERROR');
    // El 401 ya cierra la sesión desde el interceptor de apiClient.
    if (response.status === 401) return make('UNAUTHORIZED');
    if (known) return make(code as OperationErrorCode);
  }
  return make('UNKNOWN');
}

/* --------------------------------- Retiro --------------------------------- */

/** Mensajes del retiro (se mantiene el nombre: lo usan WithdrawalForm y sus tests). */
export const OPERATION_ERROR_MESSAGES = {
  VALIDATION_ERROR: 'Revisá los datos del retiro: la moneda o el monto no son válidos.',
  WITHDRAWAL_BELOW_MINIMUM: 'El monto es menor al mínimo que se puede retirar en esa moneda.',
  INSUFFICIENT_FUNDS: 'Tu saldo disponible no alcanza para este retiro.',
  IDEMPOTENCY_CONFLICT:
    'Esta solicitud ya se había enviado con otros datos. Volvé a intentar el retiro.',
  UNAUTHORIZED: 'Tu sesión expiró. Iniciá sesión nuevamente.',
  NETWORK_ERROR:
    'Tocá «Reintentar retiro»: usa la misma operación, así que no se descuenta dos veces. Antes de hacer otro retiro, revisá tus movimientos.',
  UNKNOWN: 'Ocurrió un error inesperado al realizar el retiro.',
} satisfies ErrorCatalog['messages'];

/** Traduce cualquier falla del retiro a un OperationError (la cancelación se deja pasar tal cual). */
export function toOperationError(error: unknown): unknown {
  return mapError(error, { messages: OPERATION_ERROR_MESSAGES, trustServerErrorCodes: false });
}

/* -------------------------------- Depósito -------------------------------- */

export const DEPOSIT_ERROR_MESSAGES = {
  VALIDATION_ERROR: 'Revisá los datos del depósito: la moneda o el monto no son válidos.',
  INVALID_AMOUNT:
    'El monto no es válido: tiene que ser mayor a cero, con hasta 2 decimales y hasta 16 dígitos enteros.',
  DEPOSIT_BELOW_MINIMUM: 'El monto es menor al mínimo para depositar en esa moneda.',
  DEPOSIT_ABOVE_MAXIMUM: 'El monto supera el máximo para depositar en esa moneda.',
  IDEMPOTENCY_CONFLICT:
    'Esta solicitud ya se había enviado con otros datos. Volvé a intentar el depósito.',
  WALLET_NOT_FOUND: 'No encontramos tu billetera. Cerrá sesión, volvé a ingresar y probá de nuevo.',
  BALANCE_NOT_FOUND: 'No encontramos tu saldo en esa moneda. Probá de nuevo en unos minutos.',
  UNAUTHORIZED: 'Tu sesión expiró. Iniciá sesión nuevamente.',
  NETWORK_ERROR:
    'Tocá «Reintentar depósito»: usa la misma operación, así que no se acredita dos veces. Antes de hacer otro depósito, revisá tus movimientos.',
  UNKNOWN: 'Ocurrió un error inesperado al realizar el depósito.',
} satisfies ErrorCatalog['messages'];

/** Un depósito mueve dinero: ante un 5xx no sabemos si se acreditó (NETWORK_ERROR). */
export function toDepositError(error: unknown): unknown {
  return mapError(error, { messages: DEPOSIT_ERROR_MESSAGES, trustServerErrorCodes: false });
}

/* ------------------------------- Cotización ------------------------------- */

export const QUOTE_ERROR_MESSAGES = {
  VALIDATION_ERROR: 'Revisá las monedas y el monto: algún dato no es válido.',
  SAME_CURRENCY: 'Elegí dos monedas distintas para cotizar.',
  QUOTE_AMOUNT_BELOW_MINIMUM: 'El monto es menor al mínimo para cambiar esa moneda.',
  QUOTE_AMOUNT_OUT_OF_RANGE: 'El monto está fuera del rango permitido. Probá con otro importe.',
  // Texto acordado en la propuesta del equipo (Planilla PP)
  FX_PROVIDERS_UNAVAILABLE:
    'No pudimos obtener una tasa de cambio confiable en este momento. Tu saldo no fue modificado, intentá nuevamente en unos minutos.',
  UNAUTHORIZED: 'Tu sesión expiró. Iniciá sesión nuevamente.',
  // Cotizar no mueve dinero: ante una falla de red alcanza con volver a intentar
  NETWORK_ERROR:
    'No pudimos cotizar en este momento. Revisá tu conexión e intentá de nuevo. Tu saldo no fue modificado.',
  UNKNOWN: 'Ocurrió un error inesperado al cotizar. Tu saldo no fue modificado.',
} satisfies ErrorCatalog['messages'];

export function toQuoteError(error: unknown): unknown {
  return mapError(error, { messages: QUOTE_ERROR_MESSAGES, trustServerErrorCodes: true });
}

/* -------------------------- Confirmación de compra -------------------------- */

const NEW_QUOTE = 'Pedí una nueva cotización para continuar.';

export const BUY_ERROR_MESSAGES = {
  QUOTE_EXPIRED: `La cotización venció antes de confirmar. ${NEW_QUOTE}`,
  QUOTE_ALREADY_USED: `Esta cotización ya se usó. ${NEW_QUOTE}`,
  QUOTE_NOT_FOUND: `No encontramos esta cotización. ${NEW_QUOTE}`,
  INSUFFICIENT_FUNDS: 'Tu saldo no alcanza para esta compra. Probá con un monto menor.',
  IDEMPOTENCY_CONFLICT: `Esta confirmación ya se había enviado con otros datos. ${NEW_QUOTE}`,
  VALIDATION_ERROR: `No pudimos procesar la compra. ${NEW_QUOTE}`,
  INVALID_QUOTE_ID: `No pudimos procesar la compra. ${NEW_QUOTE}`,
  INVALID_IDEMPOTENCY_KEY: `No pudimos procesar la compra. ${NEW_QUOTE}`,
  WALLET_NOT_FOUND: 'No encontramos tu billetera. Cerrá sesión, volvé a ingresar y probá de nuevo.',
  BALANCE_NOT_FOUND: 'No encontramos tu saldo en esa moneda. Probá de nuevo en unos minutos.',
  UNAUTHORIZED: 'Tu sesión expiró. Iniciá sesión nuevamente.',
  NETWORK_ERROR:
    'Tocá «Reintentar confirmación»: usa la misma operación, así que no se cobra dos veces. Antes de hacer otra compra, revisá tus movimientos.',
  UNKNOWN: 'Ocurrió un error inesperado al confirmar la compra.',
} satisfies ErrorCatalog['messages'];

export function toBuyError(error: unknown): unknown {
  return mapError(error, { messages: BUY_ERROR_MESSAGES, trustServerErrorCodes: false });
}

/* --------------------------------- Común --------------------------------- */

/**
 * ¿No sabemos si la operación se ejecutó? (sin respuesta o error 5xx). Solo en ese caso hay
 * que CONSERVAR la clave de idempotencia para reintentar; con cualquier otra respuesta
 * definitiva, el próximo intento usa una clave nueva.
 */
export function isOutcomeUnknown(error: unknown): boolean {
  return error instanceof OperationError && error.code === 'NETWORK_ERROR';
}
