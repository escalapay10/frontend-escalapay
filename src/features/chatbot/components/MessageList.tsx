import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import { Spinner } from '../../../components/ui/Spinner';
import type { ChatMessage } from '../chatbot.hooks';

interface MessageListProps {
  /** Saludo armado en el front: va siempre primero, no se envía al back ni se guarda en el historial. */
  greeting: string;
  messages: ChatMessage[];
  /** Hay una respuesta en camino: se muestra "Escribiendo…" al final. */
  isSending: boolean;
  /** Contenido extra al final, en el mismo scroll (las preguntas frecuentes con el chat vacío). */
  children?: ReactNode;
}

/**
 * Un globo del historial. El texto se pinta SIEMPRE como texto de React ({message.text}), que lo
 * escapa: si la respuesta trajera algo como "<img onerror=...>", se vería literal y no se ejecutaría.
 * Nunca usar dangerouslySetInnerHTML acá: lo que devuelve la IA no es de confianza.
 * El "Vos:" / "Asistente:" oculto (sr-only) es para lectores de pantalla: el lado y el color del
 * globo no pueden ser lo único que diga quién habla.
 */
function Bubble({ message }: { message: ChatMessage }) {
  if (message.role === 'user') {
    return (
      <div className="ml-auto max-w-[85%] rounded-2xl rounded-br-sm bg-brand-600 px-3 py-2 text-sm text-white">
        <p className="break-words whitespace-pre-wrap">
          <span className="sr-only">Vos: </span>
          {message.text}
        </p>
      </div>
    );
  }

  if (message.role === 'assistant') {
    return (
      <div className="mr-auto max-w-[85%] rounded-2xl rounded-bl-sm border border-line bg-card px-3 py-2 text-sm text-ink">
        <p className="break-words whitespace-pre-wrap">
          <span className="sr-only">Asistente: </span>
          {message.text}
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger">
      <p className="break-words">
        <span className="sr-only">Aviso: </span>
        {message.text}
      </p>
    </div>
  );
}

/**
 * Lista de mensajes del chat. Es la zona que se desplaza (`overflow-y-auto`): el contenedor padre
 * le da la altura y ella baja sola al último mensaje cada vez que llega uno nuevo.
 * `role="log"` hace que el lector de pantalla anuncie los mensajes nuevos sin interrumpir.
 */
export function MessageList({ greeting, messages, isSending, children }: MessageListProps) {
  const listRef = useRef<HTMLDivElement>(null);

  // Baja al último mensaje cuando llega uno nuevo. Con el chat vacío no baja: así el saludo
  // queda a la vista arriba y las preguntas frecuentes se recorren con el dedo.
  useEffect(() => {
    const list = listRef.current;
    if (list && (messages.length > 0 || isSending)) list.scrollTop = list.scrollHeight;
  }, [messages.length, isSending]);

  return (
    <div
      ref={listRef}
      role="log"
      aria-label="Conversación con el asistente"
      // Con tabIndex el teclado puede enfocar la zona y desplazarla con las flechas.
      tabIndex={0}
      className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-3 py-3 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-brand-500"
    >
      <div className="mr-auto max-w-[85%] rounded-2xl rounded-bl-sm border border-line bg-card px-3 py-2 text-sm text-ink">
        <p className="break-words whitespace-pre-wrap">
          <span className="sr-only">Asistente: </span>
          {greeting}
        </p>
      </div>

      {messages.map((message) => (
        <Bubble key={message.id} message={message} />
      ))}

      {isSending && (
        <div className="mr-auto flex items-center gap-2 text-sm text-muted">
          <Spinner className="h-4 w-4" />
          <span>Escribiendo…</span>
        </div>
      )}

      {children}
    </div>
  );
}
