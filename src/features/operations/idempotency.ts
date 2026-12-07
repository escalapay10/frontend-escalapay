/**
 * Clave de idempotencia de un retiro: un UUID por solicitud. Si la respuesta se pierde, el
 * front reintenta con LA MISMA clave y el backend devuelve la operación original en lugar
 * de descontar otra vez. Un retiro nuevo usa una clave nueva.
 */
export function newIdempotencyKey(): string {
  return crypto.randomUUID();
}
