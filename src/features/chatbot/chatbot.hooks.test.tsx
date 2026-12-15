import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as chatApi from './chatbot.api';
import { useChat } from './chatbot.hooks';
import type { ChatReply } from './chatbot.types';
import { CHAT_ERROR_MESSAGES, ChatError } from './chatError';

vi.mock('./chatbot.api');

/** Una promesa que resolvemos o rechazamos a mano, para controlar cuándo "llega" la respuesta. */
function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

const reply: ChatReply = { reply: '¡Hola! Te ayudo con Escala Pay.', provider: 'gemini' };

/** Deja que terminen las promesas pendientes (con relojes falsos, `await` solo no alcanza). */
async function flush() {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(0);
  });
}

describe('useChat', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(chatApi.sendChatMessage).mockResolvedValue(reply);
  });
  afterEach(() => {
    vi.useRealTimers();
    window.sessionStorage.clear();
  });

  it('arranca vacío, sin envío en curso y sin bloqueo', () => {
    const { result } = renderHook(() => useChat());
    expect(result.current).toMatchObject({ messages: [], isSending: false, cooldownSeconds: 0 });
  });

  it('send acepta el mensaje al instante, lo recorta y agrega la respuesta cuando llega', async () => {
    const pending = deferred<ChatReply>();
    vi.mocked(chatApi.sendChatMessage).mockReturnValue(pending.promise);
    const { result } = renderHook(() => useChat());

    let accepted: boolean | undefined;
    act(() => {
      accepted = result.current.send('  hola  ');
    });

    // Antes de que llegue la respuesta: tu mensaje ya está en el historial y hay un envío en curso.
    expect(accepted).toBe(true);
    expect(result.current.isSending).toBe(true);
    expect(result.current.messages).toMatchObject([{ role: 'user', text: 'hola' }]);
    expect(chatApi.sendChatMessage).toHaveBeenCalledWith('hola', expect.any(AbortSignal));

    await act(async () => pending.resolve({ reply: reply.reply, provider: 'faq' }));

    expect(result.current.isSending).toBe(false);
    expect(result.current.messages).toMatchObject([
      { role: 'user', text: 'hola' },
      { role: 'assistant', text: reply.reply, provider: 'faq' },
    ]);
    const ids = result.current.messages.map((message) => message.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('un mensaje vacío, de solo espacios o de más de 250 caracteres no se envía', () => {
    const { result } = renderHook(() => useChat());

    for (const input of ['', '   ', 'a'.repeat(251)]) {
      let accepted: boolean | undefined;
      act(() => {
        accepted = result.current.send(input);
      });
      expect(accepted, JSON.stringify(input.slice(0, 5))).toBe(false);
    }

    expect(chatApi.sendChatMessage).not.toHaveBeenCalled();
    expect(result.current.messages).toEqual([]);
  });

  it('dos send en el mismo instante mandan UN solo pedido (el candado es una ref)', async () => {
    const pending = deferred<ChatReply>();
    vi.mocked(chatApi.sendChatMessage).mockReturnValue(pending.promise);
    const { result } = renderHook(() => useChat());

    let first: boolean | undefined;
    let second: boolean | undefined;
    act(() => {
      // Mismo render, mismo `send`: el estado `isSending` todavía vale false para los dos.
      first = result.current.send('uno');
      second = result.current.send('dos');
    });

    expect(first).toBe(true);
    expect(second).toBe(false);
    expect(chatApi.sendChatMessage).toHaveBeenCalledTimes(1);
    expect(result.current.messages).toMatchObject([{ role: 'user', text: 'uno' }]);

    // Cuando llega la respuesta, el candado se abre y se puede volver a escribir.
    await act(async () => pending.resolve(reply));
    let third: boolean | undefined;
    await act(async () => {
      third = result.current.send('tres');
    });
    expect(third).toBe(true);
  });

  it('si el pedido falla muestra un aviso en español, libera el envío y no bloquea', async () => {
    vi.mocked(chatApi.sendChatMessage).mockRejectedValue(
      new ChatError('CHAT_UNAVAILABLE', CHAT_ERROR_MESSAGES.CHAT_UNAVAILABLE),
    );
    const { result } = renderHook(() => useChat());

    await act(async () => {
      result.current.send('hola');
    });

    expect(result.current.messages).toMatchObject([
      { role: 'user', text: 'hola' },
      { role: 'error', text: CHAT_ERROR_MESSAGES.CHAT_UNAVAILABLE },
    ]);
    expect(result.current).toMatchObject({ isSending: false, cooldownSeconds: 0 });

    let accepted: boolean | undefined;
    await act(async () => {
      accepted = result.current.send('de nuevo');
    });
    expect(accepted).toBe(true);
  });

  it('un error inesperado muestra el mensaje genérico, nunca el texto técnico', async () => {
    vi.mocked(chatApi.sendChatMessage).mockRejectedValue(new Error('TypeError: x is undefined'));
    const { result } = renderHook(() => useChat());

    await act(async () => {
      result.current.send('hola');
    });

    expect(result.current.messages[1]).toMatchObject({
      role: 'error',
      text: CHAT_ERROR_MESSAGES.UNKNOWN,
    });
  });

  it('un 429 bloquea el envío 60 s con cuenta regresiva y después se puede volver a escribir', async () => {
    vi.useFakeTimers();
    vi.mocked(chatApi.sendChatMessage).mockRejectedValueOnce(
      new ChatError('RATE_LIMIT_EXCEEDED', CHAT_ERROR_MESSAGES.RATE_LIMIT_EXCEEDED),
    );
    const { result } = renderHook(() => useChat());

    act(() => {
      result.current.send('uno');
    });
    await flush();

    expect(result.current.messages).toMatchObject([
      { role: 'user', text: 'uno' },
      { role: 'error', text: CHAT_ERROR_MESSAGES.RATE_LIMIT_EXCEEDED },
    ]);
    expect(result.current.cooldownSeconds).toBe(60);

    // Bloqueado: send devuelve false y no agrega nada ni llama al backend.
    let blocked: boolean | undefined;
    act(() => {
      blocked = result.current.send('dos');
    });
    expect(blocked).toBe(false);
    expect(result.current.messages).toHaveLength(2);
    expect(chatApi.sendChatMessage).toHaveBeenCalledTimes(1);

    // La cuenta baja de a un segundo.
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(result.current.cooldownSeconds).toBe(59);

    act(() => {
      vi.advanceTimersByTime(58_000);
    });
    expect(result.current.cooldownSeconds).toBe(1);

    // A los 60 s se libera solo.
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(result.current.cooldownSeconds).toBe(0);

    let free: boolean | undefined;
    await act(async () => {
      free = result.current.send('tres');
    });
    expect(free).toBe(true);
  });

  it('con userId guarda la conversación y la recupera al volver a montar (recarga)', async () => {
    const first = renderHook(() => useChat('user-1'));
    await act(async () => {
      first.result.current.send('¿Qué es Escala Pay?');
    });
    expect(first.result.current.messages).toHaveLength(2);
    first.unmount();

    const second = renderHook(() => useChat('user-1'));
    expect(second.result.current.messages).toEqual(first.result.current.messages);
  });

  it('otro usuario no ve la conversación guardada', async () => {
    const first = renderHook(() => useChat('user-1'));
    await act(async () => {
      first.result.current.send('hola');
    });
    first.unmount();

    const other = renderHook(() => useChat('user-2'));
    expect(other.result.current.messages).toEqual([]);
  });

  it('sin userId no guarda nada', async () => {
    const { result } = renderHook(() => useChat());
    await act(async () => {
      result.current.send('hola');
    });
    expect(window.sessionStorage.length).toBe(0);
  });

  it('al desmontar cancela el pedido en vuelo', () => {
    vi.mocked(chatApi.sendChatMessage).mockReturnValue(new Promise(() => undefined));
    const { result, unmount } = renderHook(() => useChat());

    act(() => {
      result.current.send('hola');
    });
    const signal = vi.mocked(chatApi.sendChatMessage).mock.calls[0][1] as AbortSignal;
    expect(signal.aborted).toBe(false);

    unmount();
    expect(signal.aborted).toBe(true);
  });
});
