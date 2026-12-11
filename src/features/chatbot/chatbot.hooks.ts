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
   * Pide la respuesta y la agrega al historial. Nunca lanza error: cualquier falla se convierte
   * en un globo de aviso. Quien la llama ya cerró el candado (sendingRef) y esta función lo abre
   * al terminar.
   */
  const deliver = useCallback(async (text: string): Promise<void> => {
    const controller = new AbortController();
    controllerRef.current = controller;
    setIsSending(true);
    setMessages((current) => [...current, { id: randomUUID(), role: 'user', text }]);

    try {
      const { reply, provider } = await sendChatMessage(text, controller.signal);
      if (controller.signal.aborted) return;
      setMessages((current) => [
        ...current,
        { id: randomUUID(), role: 'assistant', text: reply, provider },
      ]);
    } catch (error) {
      if (controller.signal.aborted) return;
      const chatError =
        error instanceof ChatError ? error : new ChatError('UNKNOWN', CHAT_ERROR_MESSAGES.UNKNOWN);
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
  }, []);

  /**
   * Valida y manda el mensaje. Responde AL INSTANTE: `true` si lo aceptó (la respuesta llega
   * después, el widget ya puede vaciar el campo) y `false` si no lo mandó (mensaje inválido,
   * envío en curso o bloqueo activo: lo escrito se conserva).
   */
  const send = useCallback(
    (input: string): boolean => {
      if (sendingRef.current || isBlocked) return false;
      const checked = checkChatMessage(input);
      if (!checked.ok) return false;

      // El candado se cierra ACÁ, de forma síncrona: una segunda llamada en el mismo instante ya lo ve.
      sendingRef.current = true;
      void deliver(checked.text);
      return true;
    },
    [isBlocked, deliver],
  );

  return { messages, isSending, cooldownSeconds, send };
}
