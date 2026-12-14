import { apiClient, getToken } from '../../lib/apiClient';
import { env } from '../../lib/env';
import type { ChatReply } from './chatbot.types';
import { ChatError, CHAT_ERROR_MESSAGES, toChatError } from './chatError';
import { mockSendChatMessage } from './mocks/chatbot.mock';

/**
 * El backend tarda hasta ~15 s en responder cuando tiene que pasar a la IA de respaldo
 * (confirmado con Back). El timeout global de apiClient también es 15 s, así que acá se sube
 * a 20 s solo para el chat: el front no abandona antes de que llegue la respuesta.
 */
export const CHAT_TIMEOUT_MS = 20_000;

/**
 * POST /api/chat. Requiere sesión (el token lo agrega apiClient). Se manda SOLO `{ message }`:
 * sin userId ni historial, porque el asistente no recuerda mensajes anteriores.
 */
export async function sendChatMessage(message: string, signal?: AbortSignal): Promise<ChatReply> {
  if (env.useMocks) return mockSendChatMessage(getToken(), message);
  try {
    const { data } = await apiClient.post<ChatReply>(
      '/chat',
      { message },
      { timeout: CHAT_TIMEOUT_MS, signal },
    );
    // Si la respuesta no trae el texto esperado, no se muestra algo vacío o roto.
    if (typeof data?.reply !== 'string') {
      throw new ChatError('UNKNOWN', CHAT_ERROR_MESSAGES.UNKNOWN);
    }
    return data;
  } catch (error) {
    throw toChatError(error);
  }
}
