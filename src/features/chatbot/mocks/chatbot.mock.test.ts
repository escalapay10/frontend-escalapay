import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MESSAGE_MAX_LENGTH } from '../messageValidation';
import { mockSendChatMessage, resetMockChat } from './chatbot.mock';

const TOKEN = 'mock-token-chat-1';
const OTHER_TOKEN = 'mock-token-chat-2';

const ask = (token: string | null, message: string) => mockSendChatMessage(token, message, 0);

describe('mockSendChatMessage (contrato de POST /api/chat)', () => {
  beforeEach(() => {
    resetMockChat();
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('un mensaje válido devuelve { reply, provider } con el texto ya recortado', async () => {
    const result = await ask(TOKEN, '   ¿Cómo funciona?   ');
    expect(result.provider).toBe('gemini');
    expect(result.reply).toContain('¿Cómo funciona?');
    expect(result.reply).not.toContain('   ');
  });

  it('sin token es UNAUTHORIZED', async () => {
    await expect(ask(null, 'hola')).rejects.toMatchObject({ code: 'UNAUTHORIZED' });
  });

  it('rechaza un mensaje vacío o de más de 250 caracteres (VALIDATION_ERROR)', async () => {
    for (const message of ['', '    ', 'a'.repeat(MESSAGE_MAX_LENGTH + 1)]) {
      await expect(ask(TOKEN, message)).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    }
    await expect(ask(TOKEN, 'a'.repeat(MESSAGE_MAX_LENGTH))).resolves.toBeDefined();
  });

  it('el sexto mensaje en un minuto es RATE_LIMIT_EXCEEDED', async () => {
    for (let i = 1; i <= 5; i += 1) {
      await expect(ask(TOKEN, `mensaje ${i}`)).resolves.toBeDefined();
    }
    await expect(ask(TOKEN, 'mensaje 6')).rejects.toMatchObject({ code: 'RATE_LIMIT_EXCEEDED' });
  });

  it('el límite es por usuario: otro usuario sigue pudiendo escribir', async () => {
    for (let i = 1; i <= 5; i += 1) await ask(TOKEN, `mensaje ${i}`);
    await expect(ask(TOKEN, 'otro')).rejects.toMatchObject({ code: 'RATE_LIMIT_EXCEEDED' });
    await expect(ask(OTHER_TOKEN, 'hola')).resolves.toBeDefined();
  });

  it('pasado el minuto se puede volver a escribir (a los 59,999 s todavía no)', async () => {
    const start = 1_000_000;
    const now = vi.spyOn(Date, 'now').mockReturnValue(start);
    for (let i = 1; i <= 5; i += 1) await ask(TOKEN, `mensaje ${i}`);

    now.mockReturnValue(start + 59_999);
    await expect(ask(TOKEN, 'todavía no')).rejects.toMatchObject({ code: 'RATE_LIMIT_EXCEEDED' });

    now.mockReturnValue(start + 60_000);
    await expect(ask(TOKEN, 'ahora sí')).resolves.toBeDefined();
  });

  it('un mensaje con [503] simula que el asistente no está disponible', async () => {
    await expect(ask(TOKEN, 'probar [503]')).rejects.toMatchObject({ code: 'CHAT_UNAVAILABLE' });
  });

  it('un mensaje con [red] simula una falla de conexión', async () => {
    await expect(ask(TOKEN, 'probar [red]')).rejects.toMatchObject({ code: 'NETWORK_ERROR' });
  });

  it('resetMockChat borra el límite', async () => {
    for (let i = 1; i <= 5; i += 1) await ask(TOKEN, `mensaje ${i}`);
    resetMockChat();
    await expect(ask(TOKEN, 'de nuevo')).resolves.toBeDefined();
  });
});
