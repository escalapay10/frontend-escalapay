import type { ChatReply } from '../chatbot.types';
import { CHAT_ERROR_MESSAGES, ChatError } from '../chatError';
import type { ChatErrorCode } from '../chatError';
import { checkChatMessage } from '../messageValidation';

/**
 * Backend simulado del chat (solo se usa con VITE_USE_MOCKS=true). Sigue el contrato real
 * de POST /api/chat:
 * - exige token (UNAUTHORIZED) y mensaje válido (VALIDATION_ERROR);
 * - límite de 5 mensajes por minuto y por usuario: el sexto da RATE_LIMIT_EXCEEDED, así se
 *   puede probar a mano el bloqueo de 60 segundos sin esperar al backend.
 *
 * Para probar a mano otros errores, escribir un mensaje que contenga:
 * - [503]  -> el asistente no está disponible (CHAT_UNAVAILABLE);
 * - [red]  -> falla de conexión (NETWORK_ERROR).
 */

const LATENCY_MS = 800;
const RATE_LIMIT = 5;
const RATE_WINDOW_MS = 60_000;
const UNAVAILABLE_TRIGGER = '[503]';
const NETWORK_TRIGGER = '[red]';

/** Momentos (en ms) de los mensajes enviados en el último minuto, por usuario. */
const sentAt = new Map<string, number[]>();

/** Reinicia el límite simulado (para los tests). */
export function resetMockChat(): void {
  sentAt.clear();
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function fail(code: ChatErrorCode): never {
  throw new ChatError(code, CHAT_ERROR_MESSAGES[code]);
}

export async function mockSendChatMessage(
  token: string | null,
  message: string,
  latencyMs = LATENCY_MS,
): Promise<ChatReply> {
  await wait(latencyMs);
  if (!token) fail('UNAUTHORIZED');

  const checked = checkChatMessage(message);
  if (!checked.ok) fail('VALIDATION_ERROR');

  const now = Date.now();
  const recent = (sentAt.get(token) ?? []).filter((time) => now - time < RATE_WINDOW_MS);
  if (recent.length >= RATE_LIMIT) {
    sentAt.set(token, recent);
    fail('RATE_LIMIT_EXCEEDED');
  }
  sentAt.set(token, [...recent, now]);

  if (checked.text.includes(UNAVAILABLE_TRIGGER)) fail('CHAT_UNAVAILABLE');
  if (checked.text.includes(NETWORK_TRIGGER)) fail('NETWORK_ERROR');

  return { reply: `Esta es una respuesta de prueba a: ${checked.text}`, provider: 'gemini' };
}
