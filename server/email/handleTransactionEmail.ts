import { createHash, timingSafeEqual } from 'node:crypto';
import { buildConfirmationEmail } from './buildConfirmationEmail.js';
import { parseOperationConfirmation } from './transactionEmail.schema.js';
import type { EmailMessage } from './transactionEmail.schema.js';

/**
 * Lógica de la Vercel Function, separada de AWS para poder testearla: `send` se inyecta.
 * En producción `send` usa SES (api/transaction-email.ts); en los tests, una función falsa.
 */
export interface TransactionEmailDeps {
  /** Secreto compartido con el back (EMAIL_FUNCTION_SECRET). */
  secret: string | undefined;
  /** Remitente verificado en SES (SES_FROM_EMAIL). */
  from: string | undefined;
  /** Envía el email y devuelve el id que asigna SES. */
  send: (email: EmailMessage, from: string) => Promise<string | undefined>;
}

function error(status: number, code: string, message: string, extra?: object): Response {
  return Response.json({ status: 'error', code, message, ...extra }, { status });
}

/**
 * Compara el secreto en tiempo constante. Con `===`, comparar tarda distinto según cuántos
 * caracteres coinciden y un atacante podría ir adivinándolo. Se comparan los hash SHA-256
 * porque timingSafeEqual exige dos buffers del mismo largo.
 */
function isSameSecret(received: string, expected: string): boolean {
  const a = createHash('sha256').update(received).digest();
  const b = createHash('sha256').update(expected).digest();
  return timingSafeEqual(a, b);
}

export async function handleTransactionEmail(
  request: Request,
  deps: TransactionEmailDeps,
): Promise<Response> {
  if (request.method !== 'POST') {
    return error(405, 'METHOD_NOT_ALLOWED', 'Solo se acepta POST.');
  }

  // Sin secreto o sin remitente configurados, la función NO queda abierta: responde 500.
  if (!deps.secret || !deps.from) {
    console.error('transaction-email: faltan EMAIL_FUNCTION_SECRET o SES_FROM_EMAIL');
    return error(500, 'INTERNAL_SERVER_ERROR', 'La función no está configurada.');
  }

  const header = request.headers.get('authorization') ?? '';
  const token = header.startsWith('Bearer ') ? header.slice('Bearer '.length) : '';
  if (!token || !isSameSecret(token, deps.secret)) {
    return error(401, 'UNAUTHORIZED', 'No autorizado.');
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return error(400, 'VALIDATION_ERROR', 'El body no es un JSON válido.');
  }

  const parsed = parseOperationConfirmation(body);
  if (!parsed.ok) {
    return error(400, 'VALIDATION_ERROR', 'Los datos del email son inválidos.', {
      errors: parsed.errors,
    });
  }

  const email = buildConfirmationEmail(parsed.data);
  try {
    const messageId = await deps.send(email, deps.from);
    return Response.json({ messageId }, { status: 202 });
  } catch (failure) {
    // Solo el nombre del error en el log: nunca el email ni los datos de la persona.
    console.error(
      'transaction-email: SES falló',
      failure instanceof Error ? failure.name : failure,
    );
    return error(502, 'EMAIL_SEND_FAILED', 'No se pudo enviar el email.');
  }
}
