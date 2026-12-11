import { AxiosError } from 'axios';
import type { AxiosAdapter } from 'axios';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient, setToken, setUnauthorizedHandler } from '../../lib/apiClient';
import { CHAT_TIMEOUT_MS, sendChatMessage } from './chatbot.api';
import type { ChatReply } from './chatbot.types';
import type { ChatErrorCode } from './chatError';

const originalAdapter = apiClient.defaults.adapter;

/** Respuesta de POST /api/chat según el contrato: solo { reply, provider }. */
const backendReply: ChatReply = {
  reply: 'Escala Pay es una billetera multimoneda.',
  provider: 'gemini',
};

interface Seen {
  method?: string;
  url?: string;
  auth?: unknown;
  body?: unknown;
  timeout?: number;
}

function backendResponds(status: number, data: unknown, seen?: (request: Seen) => void) {
  const adapter: AxiosAdapter = (config) => {
    seen?.({
      method: config.method,
      url: config.url,
      auth: config.headers.Authorization,
      body: typeof config.data === 'string' ? JSON.parse(config.data) : config.data,
      timeout: config.timeout,
    });
    const response = { status, statusText: '', data, headers: {}, config };
    if (status >= 400) {
      return Promise.reject(
        Object.assign(new Error(String(status)), { isAxiosError: true, config, response }),
      );
    }
    return Promise.resolve(response);
  };
  apiClient.defaults.adapter = adapter;
}

describe('sendChatMessage (backend real)', () => {
  beforeEach(() => {
    window.localStorage.clear();
    setUnauthorizedHandler(() => undefined);
  });
  afterEach(() => {
    apiClient.defaults.adapter = originalAdapter;
    setUnauthorizedHandler(null);
  });

  it('hace POST /chat con el token, SOLO { message } y un timeout de 20 s, y devuelve la respuesta tal cual', async () => {
    setToken('JWT');
    let seen: Seen = {};
    backendResponds(200, backendReply, (s) => (seen = s));

    await expect(sendChatMessage('¿Qué es Escala Pay?')).resolves.toEqual(backendReply);
    expect(seen).toEqual({
      method: 'post',
      url: '/chat',
      auth: 'Bearer JWT',
      body: { message: '¿Qué es Escala Pay?' },
      timeout: CHAT_TIMEOUT_MS,
    });
    expect(CHAT_TIMEOUT_MS).toBe(20_000);
  });

  it.each<[number, ChatErrorCode]>([
    [400, 'VALIDATION_ERROR'],
    [401, 'UNAUTHORIZED'],
    [429, 'RATE_LIMIT_EXCEEDED'],
    [503, 'CHAT_UNAVAILABLE'],
    [500, 'INTERNAL_SERVER_ERROR'],
  ])('un %i se informa como %s con un mensaje en español', async (status, code) => {
    backendResponds(status, { message: 'texto del backend', code });
    const error = await sendChatMessage('hola').catch((e: unknown) => e);
    expect(error).toMatchObject({ code });
    expect(error).not.toMatchObject({ message: 'texto del backend' });
  });

  it('un 401 cierra la sesión (interceptor) pero un 429 NO', async () => {
    const onUnauthorized = vi.fn();
    setUnauthorizedHandler(onUnauthorized);

    backendResponds(429, { code: 'RATE_LIMIT_EXCEEDED' });
    await sendChatMessage('hola').catch(() => undefined);
    expect(onUnauthorized).not.toHaveBeenCalled();

    backendResponds(401, { code: 'UNAUTHORIZED' });
    await sendChatMessage('hola').catch(() => undefined);
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });

  it('si se corta por tiempo (timeout) es TIMEOUT', async () => {
    apiClient.defaults.adapter = (config) =>
      Promise.reject(new AxiosError('timeout of 20000ms exceeded', 'ECONNABORTED', config));
    await expect(sendChatMessage('hola')).rejects.toMatchObject({ code: 'TIMEOUT' });
  });

  it('si no hay red es NETWORK_ERROR', async () => {
    apiClient.defaults.adapter = (config) =>
      Promise.reject(new AxiosError('Network Error', 'ERR_NETWORK', config));
    await expect(sendChatMessage('hola')).rejects.toMatchObject({ code: 'NETWORK_ERROR' });
  });

  it.each([{}, { reply: 42 }, { reply: null }, null])(
    'un 200 sin un `reply` de texto (%j) es UNKNOWN: nunca se muestra un globo vacío o roto',
    async (data) => {
      backendResponds(200, data);
      await expect(sendChatMessage('hola')).rejects.toMatchObject({ code: 'UNKNOWN' });
    },
  );
});
