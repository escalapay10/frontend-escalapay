import axios from 'axios';

export type ChatErrorCode =
  | 'VALIDATION_ERROR'
  | 'UNAUTHORIZED'
  | 'RATE_LIMIT_EXCEEDED'
  | 'CHAT_UNAVAILABLE'
  | 'INTERNAL_SERVER_ERROR'
  | 'TIMEOUT'
  | 'NETWORK_ERROR'
  | 'UNKNOWN';

/** Cuánto se bloquea el envío después de un 429. El backend no manda Retry-After (confirmado con Back). */
export const RATE_LIMIT_COOLDOWN_SECONDS = 60;

/** Error del chat ya normalizado: la UI solo mira `code` y `message`. */
export class ChatError extends Error {
  readonly code: ChatErrorCode;

  constructor(code: ChatErrorCode, message: string) {
    super(message);
    this.name = 'ChatError';
    this.code = code;
  }
}

/** Mensajes en español, independientes del texto que mande el backend (se decide por el estado HTTP). */
export const CHAT_ERROR_MESSAGES: Record<ChatErrorCode, string> = {
  VALIDATION_ERROR:
    'No pudimos enviar el mensaje. Revisá que no esté vacío y que tenga hasta 250 caracteres.',
  UNAUTHORIZED: 'Tu sesión expiró. Iniciá sesión nuevamente.',
  RATE_LIMIT_EXCEEDED:
    'Enviaste muchos mensajes seguidos. Esperá un momento para volver a escribir.',
  CHAT_UNAVAILABLE:
    'El asistente no está disponible en este momento. Probá de nuevo en unos minutos.',
  INTERNAL_SERVER_ERROR: 'Ocurrió un problema en el servidor. Probá de nuevo en unos minutos.',
  TIMEOUT: 'El asistente tardó demasiado en responder. Probá de nuevo.',
  NETWORK_ERROR: 'No pudimos conectarnos. Revisá tu conexión y probá de nuevo.',
  UNKNOWN: 'Ocurrió un error inesperado. Probá de nuevo.',
};

function chatError(code: ChatErrorCode): ChatError {
  return new ChatError(code, CHAT_ERROR_MESSAGES[code]);
}

/**
 * Traduce cualquier falla de axios a un ChatError (la cancelación se deja pasar tal cual).
 * Se decide por el estado HTTP. A diferencia de retiros y compras, acá reintentar es seguro:
 * el asistente es solo de lectura, no mueve plata.
 */
export function toChatError(error: unknown): unknown {
  if (error instanceof ChatError || axios.isCancel(error)) return error;

  if (axios.isAxiosError(error)) {
    if (!error.response) {
      // Sin respuesta: se cortó por tiempo (axios lo marca con estos códigos) o no hay red.
      const timedOut = error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT';
      return chatError(timedOut ? 'TIMEOUT' : 'NETWORK_ERROR');
    }
    switch (error.response.status) {
      case 400:
        return chatError('VALIDATION_ERROR');
      case 401:
        // El 401 ya cierra la sesión desde el interceptor de apiClient.
        return chatError('UNAUTHORIZED');
      case 429:
        return chatError('RATE_LIMIT_EXCEEDED');
      case 503:
        return chatError('CHAT_UNAVAILABLE');
      default:
        if (error.response.status >= 500) return chatError('INTERNAL_SERVER_ERROR');
    }
  }
  return chatError('UNKNOWN');
}
