import { AxiosError, CanceledError } from 'axios';
import { describe, expect, it } from 'vitest';
import {
  CHAT_ERROR_MESSAGES,
  ChatError,
  RATE_LIMIT_COOLDOWN_SECONDS,
  toChatError,
} from './chatError';
import type { ChatErrorCode } from './chatError';

/** Un error de axios con respuesta del backend (el estado HTTP es lo que decide el código). */
function httpError(status: number, data: unknown = {}): AxiosError {
  const response = { status, statusText: '', data, headers: {}, config: {} } as never;
  return new AxiosError(`status ${status}`, 'ERR_BAD_REQUEST', undefined, undefined, response);
}

describe('toChatError', () => {
  it.each<[number, ChatErrorCode]>([
    [400, 'VALIDATION_ERROR'],
    [401, 'UNAUTHORIZED'],
    [429, 'RATE_LIMIT_EXCEEDED'],
    [503, 'CHAT_UNAVAILABLE'],
    [500, 'INTERNAL_SERVER_ERROR'],
    [502, 'INTERNAL_SERVER_ERROR'],
  ])('un %i es %s, con el mensaje en español', (status, code) => {
    const error = toChatError(httpError(status));
    expect(error).toBeInstanceOf(ChatError);
    expect(error).toMatchObject({ code, message: CHAT_ERROR_MESSAGES[code] });
  });

  it('el 503 y el 500 son distintos: el 503 dice que el asistente no está disponible', () => {
    expect(toChatError(httpError(503))).toMatchObject({ code: 'CHAT_UNAVAILABLE' });
    expect(toChatError(httpError(500))).toMatchObject({ code: 'INTERNAL_SERVER_ERROR' });
  });

  it('nunca muestra el texto que manda el backend: el mensaje lo decide el front', () => {
    const error = toChatError(httpError(429, { message: 'texto del backend' }));
    expect(error).toMatchObject({ code: 'RATE_LIMIT_EXCEEDED' });
    expect(error).not.toMatchObject({ message: 'texto del backend' });
  });

  it('un estado que el front no espera (404) es UNKNOWN', () => {
    expect(toChatError(httpError(404))).toMatchObject({ code: 'UNKNOWN' });
  });

  it.each(['ECONNABORTED', 'ETIMEDOUT'])('sin respuesta y con %s es TIMEOUT', (axiosCode) => {
    expect(toChatError(new AxiosError('timeout', axiosCode))).toMatchObject({ code: 'TIMEOUT' });
  });

  it('sin respuesta y sin cortar por tiempo (red caída) es NETWORK_ERROR', () => {
    expect(toChatError(new AxiosError('Network Error', 'ERR_NETWORK'))).toMatchObject({
      code: 'NETWORK_ERROR',
    });
  });

  it('una cancelación pasa tal cual (no es un error para mostrar)', () => {
    const cancel = new CanceledError();
    expect(toChatError(cancel)).toBe(cancel);
  });

  it('un ChatError ya normalizado pasa tal cual', () => {
    const already = new ChatError('CHAT_UNAVAILABLE', CHAT_ERROR_MESSAGES.CHAT_UNAVAILABLE);
    expect(toChatError(already)).toBe(already);
  });

  it('una falla que no es de axios es UNKNOWN', () => {
    expect(toChatError(new Error('boom'))).toMatchObject({ code: 'UNKNOWN' });
  });
});

describe('RATE_LIMIT_COOLDOWN_SECONDS', () => {
  it('el bloqueo después de un 429 dura 60 segundos (el límite es de 5 mensajes por minuto)', () => {
    expect(RATE_LIMIT_COOLDOWN_SECONDS).toBe(60);
  });
});
