export type WalletErrorCode = 'UNAUTHORIZED' | 'NETWORK_ERROR' | 'UNKNOWN';

/** Error de la billetera ya normalizado: la UI solo mira `code` y `message`. */
export class WalletError extends Error {
  readonly code: WalletErrorCode;

  constructor(code: WalletErrorCode, message: string) {
    super(message);
    this.name = 'WalletError';
    this.code = code;
  }
}

/** Mensajes en español, independientes del texto que mande el backend. */
export const WALLET_ERROR_MESSAGES: Record<WalletErrorCode, string> = {
  UNAUTHORIZED: 'Tu sesión expiró. Iniciá sesión nuevamente.',
  NETWORK_ERROR: 'No pudimos cargar tus saldos. Intentá nuevamente en unos minutos.',
  UNKNOWN: 'Ocurrió un error inesperado al cargar tus saldos.',
};
