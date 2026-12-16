import { z } from 'zod';
import type { ChatMessage } from './chatbot.hooks';

/** Cuántos mensajes se guardan como máximo (los más nuevos). */
export const CHAT_HISTORY_MAX = 30;

/** Prefijo de las claves: `escalapay.chat.<userId>`. clearAllChatHistories lo usa para encontrarlas. */
const KEY_PREFIX = 'escalapay.chat.';

/**
 * Forma de un mensaje guardado: la misma que ChatMessage. Lo que se lee del storage se valida
 * porque el usuario lo puede editar desde las DevTools o puede venir de una versión vieja.
 */
const chatMessageSchema = z.discriminatedUnion('role', [
  z.object({ id: z.string().min(1), role: z.literal('user'), text: z.string() }),
  z.object({
    id: z.string().min(1),
    role: z.literal('assistant'),
    text: z.string(),
    provider: z.enum(['gemini', 'openrouter', 'faq']),
  }),
  z.object({ id: z.string().min(1), role: z.literal('error'), text: z.string() }),
]);

const chatHistorySchema = z.array(chatMessageSchema);

function storageKey(userId: string): string {
  return `${KEY_PREFIX}${userId}`;
}

/**
 * Historial guardado de ese usuario en esta pestaña. Nunca lanza error: si no hay nada, el dato
 * está roto o el storage no está disponible, devuelve un historial vacío.
 */
export function loadChatHistory(userId: string): ChatMessage[] {
  try {
    const raw = window.sessionStorage.getItem(storageKey(userId));
    if (raw === null) return [];
    const result = chatHistorySchema.safeParse(JSON.parse(raw));
    return result.success ? result.data.slice(-CHAT_HISTORY_MAX) : [];
  } catch {
    return [];
  }
}

/** Guarda los últimos CHAT_HISTORY_MAX mensajes. Si el storage falla, el chat sigue andando en memoria. */
export function saveChatHistory(userId: string, messages: ChatMessage[]): void {
  try {
    window.sessionStorage.setItem(
      storageKey(userId),
      JSON.stringify(messages.slice(-CHAT_HISTORY_MAX)),
    );
  } catch {
    // storage lleno o bloqueado: no se guarda y listo
  }
}

/** Borra el historial de todos los usuarios en esta pestaña. Se llama al cerrar sesión. */
export function clearAllChatHistories(): void {
  try {
    const keys: string[] = [];
    for (let i = 0; i < window.sessionStorage.length; i++) {
      const key = window.sessionStorage.key(i);
      if (key?.startsWith(KEY_PREFIX)) keys.push(key);
    }
    // Se borra después de recorrer: borrar mientras se recorre corre los índices y saltea claves.
    keys.forEach((key) => window.sessionStorage.removeItem(key));
  } catch {
    // nada que hacer si el storage no está disponible
  }
}
