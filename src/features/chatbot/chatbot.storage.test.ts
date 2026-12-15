import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ChatMessage } from './chatbot.hooks';
import {
  CHAT_HISTORY_MAX,
  clearAllChatHistories,
  loadChatHistory,
  saveChatHistory,
} from './chatbot.storage';

const conversation: ChatMessage[] = [
  { id: '1', role: 'user', text: '¿Qué es Escala Pay?' },
  { id: '2', role: 'assistant', text: 'Una billetera multi-moneda.', provider: 'faq' },
  { id: '3', role: 'error', text: 'No pudimos responder.' },
];

afterEach(() => {
  window.sessionStorage.clear();
  vi.restoreAllMocks();
});

describe('chatbot.storage', () => {
  it('guarda y recupera el historial del usuario', () => {
    saveChatHistory('user-1', conversation);
    expect(loadChatHistory('user-1')).toEqual(conversation);
  });

  it('cada usuario tiene su propio historial', () => {
    saveChatHistory('user-1', conversation);
    expect(loadChatHistory('user-2')).toEqual([]);
  });

  it(`guarda solo los últimos ${CHAT_HISTORY_MAX} mensajes`, () => {
    const many: ChatMessage[] = Array.from({ length: CHAT_HISTORY_MAX + 5 }, (_, i) => ({
      id: String(i),
      role: 'user',
      text: `mensaje ${i}`,
    }));
    saveChatHistory('user-1', many);

    const loaded = loadChatHistory('user-1');
    expect(loaded).toHaveLength(CHAT_HISTORY_MAX);
    expect(loaded[0].text).toBe('mensaje 5');
    expect(loaded.at(-1)?.text).toBe(`mensaje ${CHAT_HISTORY_MAX + 4}`);
  });

  it('devuelve vacío si el dato no es JSON', () => {
    window.sessionStorage.setItem('escalapay.chat.user-1', '{roto');
    expect(loadChatHistory('user-1')).toEqual([]);
  });

  it('devuelve vacío si el dato no tiene la forma de un mensaje', () => {
    window.sessionStorage.setItem(
      'escalapay.chat.user-1',
      JSON.stringify([{ id: '1', role: 'assistant', text: 'hola', provider: 'chatgpt' }]),
    );
    expect(loadChatHistory('user-1')).toEqual([]);
  });

  it('si el storage falla, no rompe: carga vacío y guardar no lanza error', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('bloqueado');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('lleno');
    });
    expect(loadChatHistory('user-1')).toEqual([]);
    expect(() => saveChatHistory('user-1', conversation)).not.toThrow();
  });

  it('al cerrar sesión borra los historiales del chat y nada más', () => {
    saveChatHistory('user-1', conversation);
    saveChatHistory('user-2', conversation);
    window.sessionStorage.setItem('otra.clave', 'queda');

    clearAllChatHistories();

    expect(loadChatHistory('user-1')).toEqual([]);
    expect(loadChatHistory('user-2')).toEqual([]);
    expect(window.sessionStorage.getItem('otra.clave')).toBe('queda');
  });
});
