/** Quién generó la respuesta (contrato de POST /api/chat). "faq" = respuesta de las preguntas frecuentes. */
export type ChatProvider = 'gemini' | 'openrouter' | 'faq';

/** Respuesta 200 de POST /api/chat. `reply` es texto plano: se muestra siempre como texto, nunca como HTML. */
export interface ChatReply {
  reply: string;
  provider: ChatProvider;
}
