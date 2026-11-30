import type { AuthErrorCode } from '../../types';

/** Error de autenticación ya normalizado: la UI solo mira `code` y `message`. */
export class AuthError extends Error {
  readonly code: AuthErrorCode;

  constructor(code: AuthErrorCode, message: string) {
    super(message);
    this.name = 'AuthError';
    this.code = code;
  }
}

/**
 * Mensajes por código. Se muestran en español y NO dependen del texto que mande
 * el backend (así, si cambia su redacción, la UI no se rompe).
 */
export const AUTH_ERROR_MESSAGES: Record<AuthErrorCode, string> = {
  VALIDATION_ERROR: 'Revisá los datos ingresados e intentá nuevamente.',
  INVALID_CREDENTIALS: 'Email o contraseña incorrectos.',
  EMAIL_ALREADY_EXISTS: 'Ya existe una cuenta con ese email.',
  INVALID_TOKEN: 'Tu sesión expiró. Iniciá sesión nuevamente.',
  NETWORK_ERROR: 'No pudimos conectarnos con el servidor. Intentá nuevamente en unos minutos.',
  UNKNOWN: 'Ocurrió un error inesperado. Intentá nuevamente.',
};
