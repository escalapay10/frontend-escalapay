import { useCallback, useEffect, useRef, useState } from 'react';
import { randomUUID } from '../../lib/uuid';
import { sendChatMessage } from './chatbot.api';
import type { ChatProvider } from './chatbot.types';
import { CHAT_ERROR_MESSAGES, ChatError, RATE_LIMIT_COOLDOWN_SECONDS } from './chatError';
import { checkChatMessage } from './messageValidation';

/** Un globo del historial. `error` es un aviso del sistema, no algo que dijo el asistente. */
export type ChatMessage =
  | { id: string; role: 'user'; text: string }
  | { id: string; role: 'assistant'; text: string; provider: ChatProvider }
  | { id: string; role: 'error'; text: string };

/** Bloqueo por 429: `until` es cuándo termina y `now` el último instante medido (ambos en ms). */
interface Cooldown {
  until: number;
  now: number;
}

/**
 * Estado del chat: historial, envío en curso y bloqueo por límite de mensajes.
 * - El historial vive solo en memoria (el backend no guarda ni devuelve conversaciones). Como el
 *   widget se monta una sola vez en AppLayout, se conserva al cambiar de página.
 * - Si el backend responde 429, se bloquea el envío 60 s con una cuenta regresiva propia
 *   (no manda Retry-After).
 * - Si el componente se desmonta con una respuesta en camino, el pedido se cancela
 *   (AbortController) para no actualizar un estado que ya no existe.
 */
export function useChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isSending, setIsSending] = useState(false);
  const [cooldown, setCooldown] = useState<Cooldown | null>(null);

  // Candado contra el doble envío: el estado se actualiza en el próximo render, la ref al instante.
  const sendingRef = useRef(false);
  const controllerRef = useRef<AbortController | null>(null);

  const isBlocked = cooldown !== null;
  const cooldownSeconds = cooldown ? Math.ceil((cooldown.until - cooldown.now) / 1000) : 0;

  useEffect(() => {
    if (!isBlocked) return;
    const timer = setInterval(() => {
      const now = Date.now();
      setCooldown((current) => (current && now < current.until ? { ...current, now } : null));
    }, 1000);
    return () => clearInterval(timer);
  }, [isBlocked]);

  useEffect(() => {
    return () => controllerRef.current?.abort();
  }, []);

  /**
   * Valida y envía. Devuelve `true` si el mensaje se aceptó (el widget puede vaciar el campo) y
   * `false` si no se envió (mensaje inválido, envío en curso o bloqueo activo).
   */
  const send = useCallback(
    async (input: string): Promise<boolean> => {
      if (sendingRef.current || isBlocked) return false;
      const checked = checkChatMessage(input);
      if (!checked.ok) return false;

      const controller = new AbortController();
      controllerRef.current = controller;
      sendingRef.current = true;
      setIsSending(true);
      setMessages((current) => [
        ...current,
        { id: randomUUID(), role: 'user', text: checked.text },
      ]);

      try {
        const { reply, provider } = await sendChatMessage(checked.text, controller.signal);
        if (controller.signal.aborted) return true;
        setMessages((current) => [
          ...current,
          { id: randomUUID(), role: 'assistant', text: reply, provider },
        ]);
      } catch (error) {
        if (controller.signal.aborted) return true;
        const chatError =
          error instanceof ChatError
            ? error
            : new ChatError('UNKNOWN', CHAT_ERROR_MESSAGES.UNKNOWN);
        setMessages((current) => [
          ...current,
          { id: randomUUID(), role: 'error', text: chatError.message },
        ]);
        if (chatError.code === 'RATE_LIMIT_EXCEEDED') {
          const now = Date.now();
          setCooldown({ until: now + RATE_LIMIT_COOLDOWN_SECONDS * 1000, now });
        }
      } finally {
        sendingRef.current = false;
        if (!controller.signal.aborted) setIsSending(false);
      }
      return true;
    },
    [isBlocked],
  );

  return { messages, isSending, cooldownSeconds, send };
}
