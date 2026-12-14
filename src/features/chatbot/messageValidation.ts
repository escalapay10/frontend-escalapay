/** Máximo de caracteres del mensaje (contrato de POST /api/chat). */
export const MESSAGE_MAX_LENGTH = 250;

export type MessageCheck = { ok: true; text: string } | { ok: false; error: string };

/**
 * Valida lo que escribe la persona ANTES de mandarlo al chat: sin espacios al inicio ni al
 * final, no vacío y de hasta 250 caracteres. Si está bien, devuelve el texto ya recortado
 * (es lo que hay que enviar). El backend vuelve a validar todo: esto solo avisa antes y
 * evita gastar uno de los 5 envíos por minuto en un mensaje que se iba a rechazar.
 */
export function checkChatMessage(input: string): MessageCheck {
  const text = input.trim();
  if (!text) return { ok: false, error: 'Escribí un mensaje.' };
  if (text.length > MESSAGE_MAX_LENGTH) {
    return {
      ok: false,
      error: `El mensaje no puede superar los ${MESSAGE_MAX_LENGTH} caracteres.`,
    };
  }
  return { ok: true, text };
}
