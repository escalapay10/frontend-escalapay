interface FaqListProps {
  /** Se llama con el texto de la pregunta elegida; quien la usa decide enviarla al chat. */
  onSelect: (question: string) => void;
  /** Sin envío posible (hay una respuesta en camino o el bloqueo por límite está activo). */
  disabled?: boolean;
  /**
   * true: va dentro del scroll de la conversación (chat vacío), sin altura ni scroll propios.
   * false: franja entre la conversación y el campo de texto, con scroll propio.
   */
  embedded?: boolean;
}

/**
 * Las 10 preguntas frecuentes del contrato del chat (sección 7), tal cual están escritas ahí.
 * Si el contrato cambia, se actualiza esta lista. Cada pregunta tiene menos de 250 caracteres,
 * así que siempre pasa la validación del mensaje.
 */
const FAQ_QUESTIONS: ReadonlyArray<string> = [
  '¿Qué es Escala Pay?',
  '¿Qué monedas puedo utilizar?',
  '¿Cómo puedo consultar mi saldo?',
  '¿Cómo puedo convertir monedas?',
  '¿Qué es una cotización?',
  '¿Cuánto tiempo dura una cotización?',
  '¿Escala Pay cobra comisiones?',
  '¿Dónde puedo ver mis movimientos?',
  '¿Puedo consultar el historial de tasas?',
  '¿Puedo realizar una operación desde el chat?',
];

/**
 * Preguntas sugeridas para no tener que escribir (útil en el celular, donde escribir cuesta más).
 * Tocar una equivale a escribirla y enviarla. Con el chat vacío va debajo del saludo, en el mismo
 * scroll (un solo scroll en pantallas chicas). Con conversación, es una franja con altura máxima
 * y scroll propio, para que la conversación siga a la vista.
 */
export function FaqList({ onSelect, disabled = false, embedded = false }: FaqListProps) {
  return (
    <div
      id="chatbot-faq"
      className={
        embedded ? 'pt-1' : 'max-h-40 shrink-0 overflow-y-auto border-t border-line px-3 py-3'
      }
    >
      <p className="text-sm font-medium text-ink">Preguntas frecuentes</p>
      <p className="mt-0.5 text-sm text-muted">Tocá una pregunta o escribí la tuya.</p>

      <ul className="mt-3 flex flex-col gap-2">
        {FAQ_QUESTIONS.map((question) => (
          <li key={question}>
            <button
              type="button"
              disabled={disabled}
              onClick={() => onSelect(question)}
              className="min-h-11 w-full rounded-lg border border-line bg-card px-3 py-2 text-left text-sm text-ink hover:border-brand-300 hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:border-line disabled:hover:bg-card"
            >
              {question}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
