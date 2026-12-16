import { useEffect, useRef, useState } from 'react';
import type { FormEvent, KeyboardEvent } from 'react';
import { Button } from '../../../components/ui/Button';
import { useAuth } from '../../auth/useAuth';
import { useChat } from '../chatbot.hooks';
import { checkChatMessage, MESSAGE_MAX_LENGTH } from '../messageValidation';
import { FaqList } from './FaqList';
import { MessageList } from './MessageList';

/**
 * Asistente flotante de Escala Pay: una burbuja fija abajo a la derecha que abre un panel de chat.
 *
 * Va DENTRO del div #chatbot-slot de AppLayout (que ya es `fixed`), así que se muestra en todas las
 * pantallas con sesión y, como AppLayout no se desmonta al cambiar de página, el historial se
 * conserva al navegar. Al cerrar sesión AppLayout se desmonta y la conversación se borra: el
 * próximo usuario en ese navegador no ve la de otro.
 *
 * Celular (uso principal): el panel ocupa casi todo el ancho (`inset-x-2`), el campo de texto usa
 * 16 px (con menos, Safari hace zoom al enfocarlo) y todos los botones miden al menos 44 px.
 */
export function ChatbotWidget() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const { messages, isSending, cooldownSeconds, send } = useChat(user?.id);
  // Las preguntas frecuentes arrancan visibles solo si no hay conversación guardada.
  const [showFaq, setShowFaq] = useState(messages.length === 0);

  // Mismo criterio que el saludo del dashboard: solo el primer nombre.
  const firstName = user?.name?.trim().split(/\s+/)[0] || undefined;
  const greeting = `${firstName ? `¡Hola, ${firstName}!` : '¡Hola!'} Soy el asistente de Escala Pay. Puedo responderte dudas sobre la app. Elegí una pregunta frecuente o escribí la tuya.`;

  const bubbleRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLElement>(null);

  // Al abrir, el foco pasa al panel: quien navega con teclado o lector de pantalla entra al chat.
  useEffect(() => {
    if (open) panelRef.current?.focus();
  }, [open]);

  // Al abrir la franja de preguntas con conversación, la charla se achica y quedaría mostrando
  // el saludo: la bajamos al último mensaje para que la respuesta siga a la vista.
  useEffect(() => {
    if (!showFaq || messages.length === 0) return;
    const log = panelRef.current?.querySelector<HTMLElement>('[role="log"]');
    if (log) log.scrollTop = log.scrollHeight;
  }, [showFaq, messages.length]);

  const check = checkChatMessage(draft);
  const isBlocked = cooldownSeconds > 0;
  const canSend = check.ok && !isSending && !isBlocked;
  // Vacío no es un error que mostrar: el botón queda deshabilitado y listo. Solo avisamos el largo.
  const lengthError = draft.trim() !== '' && !check.ok ? check.error : null;

  function close() {
    setOpen(false);
    bubbleRef.current?.focus();
  }

  function handlePanelKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key === 'Escape') close();
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // Solo se vacía el campo si el mensaje se aceptó; si no, lo escrito se conserva.
    if (send(draft)) {
      setDraft('');
      setShowFaq(false);
    }
  }

  // Al elegir una pregunta se cierra la lista, así la respuesta queda a la vista.
  function handleFaqSelect(question: string) {
    if (send(question)) setShowFaq(false);
  }

  return (
    <>
      {open && (
        <section
          ref={panelRef}
          id="chatbot-panel"
          role="dialog"
          aria-label="Asistente de Escala Pay"
          tabIndex={-1}
          onKeyDown={handlePanelKeyDown}
          className="fixed inset-x-2 bottom-20 flex h-[min(34rem,calc(100dvh-9rem))] flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-xl focus:outline-none sm:inset-x-auto sm:right-4 sm:w-96"
        >
          <header className="bg-brand-600 px-4 py-3 text-white">
            <h2 className="font-semibold">Asistente de Escala Pay</h2>
          </header>

          <p className="border-b border-line bg-brand-50 px-3 py-2 text-xs text-muted">
            Respondo consultas sobre Escala Pay. No hago operaciones y respondo cada pregunta por
            separado.
          </p>

          {/* Chat vacío: saludo y preguntas en un solo scroll. Con conversación: la lista es una
              franja aparte que se abre y cierra con el botón. */}
          <MessageList greeting={greeting} messages={messages} isSending={isSending}>
            {showFaq && messages.length === 0 && (
              <FaqList embedded onSelect={handleFaqSelect} disabled={isSending || isBlocked} />
            )}
          </MessageList>

          {showFaq && messages.length > 0 && (
            <FaqList onSelect={handleFaqSelect} disabled={isSending || isBlocked} />
          )}

          <form onSubmit={handleSubmit} className="border-t border-line bg-card p-3">
            <button
              type="button"
              aria-expanded={showFaq}
              aria-controls="chatbot-faq"
              onClick={() => setShowFaq((current) => !current)}
              className="mb-2 min-h-11 text-sm font-medium text-brand-700 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500"
            >
              {showFaq ? 'Ocultar preguntas frecuentes' : 'Ver preguntas frecuentes'}
            </button>

            {isBlocked && (
              // aria-hidden: anunciar el contador cada segundo molestaría. El aviso de límite ya
              // está en el historial y el botón vuelve a habilitarse solo.
              <p aria-hidden="true" className="mb-2 text-sm text-warning">
                Esperá {cooldownSeconds} s para volver a escribir.
              </p>
            )}

            <div className="flex gap-2">
              <input
                type="text"
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                aria-label="Escribí tu mensaje"
                aria-describedby="chatbot-counter"
                aria-invalid={lengthError !== null}
                placeholder="Escribí tu consulta"
                autoComplete="off"
                enterKeyHint="send"
                className="h-12 min-w-0 flex-1 rounded-lg border border-field bg-card px-3 text-base text-ink placeholder:text-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500"
              />
              <Button type="submit" size="lg" disabled={!canSend}>
                Enviar
              </Button>
            </div>

            <p
              id="chatbot-counter"
              className={`mt-1 text-xs ${lengthError ? 'text-danger' : 'text-muted'}`}
            >
              {lengthError ?? `${draft.trim().length}/${MESSAGE_MAX_LENGTH} caracteres`}
            </p>
          </form>
        </section>
      )}

      <button
        ref={bubbleRef}
        type="button"
        aria-expanded={open}
        aria-controls="chatbot-panel"
        aria-label={open ? 'Cerrar el asistente' : 'Abrir el asistente'}
        onClick={() => (open ? close() : setOpen(true))}
        className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-600 text-white shadow-lg transition-colors hover:bg-brand-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="h-6 w-6"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path
            d={
              open
                ? 'M6 6l12 12M18 6 6 18' // X: cerrar
                : 'M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z' // globo de chat
            }
          />
        </svg>
      </button>
    </>
  );
}
