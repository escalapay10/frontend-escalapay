import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { sendChatMessage } from '../chatbot.api';
import type { ChatReply } from '../chatbot.types';
import { useAuth } from '../../auth/useAuth';
import { saveChatHistory } from '../chatbot.storage';
import { CHAT_ERROR_MESSAGES, ChatError } from '../chatError';
import { ChatbotWidget } from './ChatbotWidget';

vi.mock('../chatbot.api');
// El widget toma el usuario de la sesión: en los tests simulamos uno sin montar el AuthProvider.
vi.mock('../../auth/useAuth');

function mockUser(name: string) {
  vi.mocked(useAuth).mockReturnValue({
    user: { id: 'user-1', email: 'seba@test.com', name },
  } as ReturnType<typeof useAuth>);
}

const reply: ChatReply = { reply: 'Escala Pay es una billetera multimoneda.', provider: 'faq' };

/** Una promesa que resolvemos a mano, para ver el estado "enviando" antes de que llegue la respuesta. */
function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

const bubble = () => screen.getByRole('button', { name: /el asistente$/ });
const panel = () => screen.getByRole('dialog', { name: 'Asistente de Escala Pay' });
const input = () => screen.getByLabelText('Escribí tu mensaje');
const sendButton = () => screen.getByRole('button', { name: 'Enviar' });

describe('ChatbotWidget', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(sendChatMessage).mockResolvedValue(reply);
    mockUser('Sebastián Pérez');
  });
  afterEach(() => {
    window.sessionStorage.clear();
  });

  it('arranca cerrado: solo se ve la burbuja', () => {
    render(<ChatbotWidget />);
    expect(screen.getByRole('button', { name: 'Abrir el asistente' })).toHaveAttribute(
      'aria-expanded',
      'false',
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('al abrir muestra el aviso de solo consulta, las 10 preguntas y mueve el foco al panel', async () => {
    const user = userEvent.setup();
    render(<ChatbotWidget />);

    await user.click(screen.getByRole('button', { name: 'Abrir el asistente' }));

    expect(panel()).toHaveFocus();
    expect(screen.getByRole('button', { name: 'Cerrar el asistente' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    expect(
      screen.getByText(/No hago operaciones y respondo cada pregunta por separado/),
    ).toBeInTheDocument();
    expect(screen.getByText('Preguntas frecuentes')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '¿Qué es Escala Pay?' })).toBeInTheDocument();
  });

  it('saluda con el primer nombre y muestra el saludo antes que las preguntas frecuentes', async () => {
    const user = userEvent.setup();
    render(<ChatbotWidget />);
    await user.click(bubble());

    const greeting = screen.getByText(/¡Hola, Sebastián! Soy el asistente de Escala Pay/);
    const faqTitle = screen.getByText('Preguntas frecuentes');
    expect(
      greeting.compareDocumentPosition(faqTitle) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    // El saludo es del front: no se manda al back.
    expect(sendChatMessage).not.toHaveBeenCalled();
  });

  it('con el chat vacío, saludo y preguntas comparten un solo scroll (la conversación)', async () => {
    const user = userEvent.setup();
    render(<ChatbotWidget />);
    await user.click(bubble());

    const log = screen.getByRole('log', { name: 'Conversación con el asistente' });
    expect(within(log).getByText(/Soy el asistente de Escala Pay/)).toBeInTheDocument();
    expect(within(log).getByRole('button', { name: '¿Qué es Escala Pay?' })).toBeInTheDocument();
  });

  it('con conversación, las preguntas se abren en una franja aparte, fuera del scroll de la charla', async () => {
    const user = userEvent.setup();
    render(<ChatbotWidget />);
    await user.click(bubble());
    await user.click(screen.getByRole('button', { name: '¿Qué es Escala Pay?' }));
    await screen.findByText(reply.reply);

    await user.click(screen.getByRole('button', { name: 'Ver preguntas frecuentes' }));

    const log = screen.getByRole('log', { name: 'Conversación con el asistente' });
    const faqButton = screen.getByRole('button', { name: '¿Qué monedas puedo utilizar?' });
    expect(log).not.toContainElement(faqButton);
  });

  it('sin nombre saluda igual, sin coma ni "undefined"', async () => {
    mockUser('   ');
    const user = userEvent.setup();
    render(<ChatbotWidget />);
    await user.click(bubble());

    expect(screen.getByText(/^¡Hola! Soy el asistente de Escala Pay/)).toBeInTheDocument();
  });

  it('después de una respuesta se pueden volver a ver las preguntas frecuentes', async () => {
    const user = userEvent.setup();
    render(<ChatbotWidget />);
    await user.click(bubble());
    await user.click(screen.getByRole('button', { name: '¿Qué es Escala Pay?' }));
    await screen.findByText(reply.reply);

    const toggle = screen.getByRole('button', { name: 'Ver preguntas frecuentes' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await user.click(toggle);

    expect(screen.getByRole('button', { name: 'Ocultar preguntas frecuentes' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    expect(
      screen.getByRole('button', { name: '¿Cuánto tiempo dura una cotización?' }),
    ).toBeEnabled();
    // La conversación sigue a la vista.
    expect(screen.getByText(reply.reply)).toBeInTheDocument();
  });

  it('con una conversación guardada (recarga) la muestra y arranca con las preguntas ocultas', async () => {
    saveChatHistory('user-1', [
      { id: '1', role: 'user', text: 'pregunta vieja' },
      { id: '2', role: 'assistant', text: 'respuesta vieja', provider: 'gemini' },
    ]);
    const user = userEvent.setup();
    render(<ChatbotWidget />);
    await user.click(bubble());

    expect(screen.getByText('respuesta vieja')).toBeInTheDocument();
    expect(screen.queryByText('Preguntas frecuentes')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Ver preguntas frecuentes' })).toBeInTheDocument();
  });

  it('se cierra tocando la burbuja de nuevo', async () => {
    const user = userEvent.setup();
    render(<ChatbotWidget />);

    await user.click(bubble());
    await user.click(bubble());

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('Esc cierra el panel y devuelve el foco a la burbuja', async () => {
    const user = userEvent.setup();
    render(<ChatbotWidget />);
    await user.click(bubble());

    await user.keyboard('{Escape}');

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(bubble()).toHaveFocus();
  });

  it('tocar una pregunta frecuente la envía y muestra la conversación en lugar de la lista', async () => {
    const user = userEvent.setup();
    render(<ChatbotWidget />);
    await user.click(bubble());

    await user.click(screen.getByRole('button', { name: '¿Qué es Escala Pay?' }));

    expect(sendChatMessage).toHaveBeenCalledWith('¿Qué es Escala Pay?', expect.any(AbortSignal));
    expect(await screen.findByText(reply.reply)).toBeInTheDocument();
    expect(screen.getByText('¿Qué es Escala Pay?')).toBeInTheDocument();
    expect(screen.queryByText('Preguntas frecuentes')).not.toBeInTheDocument();
  });

  it('al enviar, el campo se vacía enseguida (sin esperar la respuesta) y no deja mandar otro mensaje', async () => {
    const user = userEvent.setup();
    const pending = deferred<ChatReply>();
    vi.mocked(sendChatMessage).mockReturnValue(pending.promise);
    render(<ChatbotWidget />);
    await user.click(bubble());

    await user.type(input(), 'hola');
    await user.click(sendButton());

    expect(input()).toHaveValue('');
    expect(sendChatMessage).toHaveBeenCalledWith('hola', expect.any(AbortSignal));
    expect(screen.getByText('Escribiendo…')).toBeInTheDocument();

    // Mientras espera, aunque escriba algo nuevo, no puede enviar.
    await user.type(input(), 'otra');
    expect(sendButton()).toBeDisabled();

    await act(async () => pending.resolve(reply));
    expect(await screen.findByText(reply.reply)).toBeInTheDocument();
    expect(sendButton()).toBeEnabled();
  });

  it('Enter envía el mensaje', async () => {
    const user = userEvent.setup();
    render(<ChatbotWidget />);
    await user.click(bubble());

    await user.type(input(), 'hola{Enter}');

    expect(sendChatMessage).toHaveBeenCalledTimes(1);
    expect(sendChatMessage).toHaveBeenCalledWith('hola', expect.any(AbortSignal));
  });

  it('"Enviar" está deshabilitado con el campo vacío y el contador cuenta sin los espacios de los bordes', async () => {
    const user = userEvent.setup();
    render(<ChatbotWidget />);
    await user.click(bubble());

    expect(sendButton()).toBeDisabled();
    expect(screen.getByText('0/250 caracteres')).toBeInTheDocument();

    await user.type(input(), '  hola  ');
    expect(sendButton()).toBeEnabled();
    expect(screen.getByText('4/250 caracteres')).toBeInTheDocument();
    expect(input()).toHaveAttribute('aria-invalid', 'false');
  });

  it('más de 250 caracteres muestra el error, marca el campo y no deja enviar (lo escrito se conserva)', async () => {
    const user = userEvent.setup();
    render(<ChatbotWidget />);
    await user.click(bubble());

    await user.click(input());
    await user.paste('a'.repeat(251));

    expect(screen.getByText('El mensaje no puede superar los 250 caracteres.')).toBeInTheDocument();
    expect(input()).toHaveAttribute('aria-invalid', 'true');
    expect(input()).toHaveValue('a'.repeat(251));
    expect(sendButton()).toBeDisabled();
  });

  it('si el asistente falla, muestra el aviso en español dentro de la conversación', async () => {
    const user = userEvent.setup();
    vi.mocked(sendChatMessage).mockRejectedValue(
      new ChatError('CHAT_UNAVAILABLE', CHAT_ERROR_MESSAGES.CHAT_UNAVAILABLE),
    );
    render(<ChatbotWidget />);
    await user.click(bubble());

    await user.type(input(), 'hola{Enter}');

    expect(await screen.findByText(CHAT_ERROR_MESSAGES.CHAT_UNAVAILABLE)).toBeInTheDocument();
    expect(input()).toHaveValue('');
  });

  it('con un 429 muestra la cuenta regresiva, bloquea el envío y conserva lo que se escribe', async () => {
    const user = userEvent.setup();
    vi.mocked(sendChatMessage).mockRejectedValue(
      new ChatError('RATE_LIMIT_EXCEEDED', CHAT_ERROR_MESSAGES.RATE_LIMIT_EXCEEDED),
    );
    render(<ChatbotWidget />);
    await user.click(bubble());
    await user.click(screen.getByRole('button', { name: '¿Qué es Escala Pay?' }));

    expect(await screen.findByText(/Esperá \d+ s para volver a escribir/)).toBeInTheDocument();
    expect(screen.getByText(CHAT_ERROR_MESSAGES.RATE_LIMIT_EXCEEDED)).toBeInTheDocument();

    await user.type(input(), 'otra{Enter}');
    expect(sendButton()).toBeDisabled();
    expect(input()).toHaveValue('otra');
    expect(sendChatMessage).toHaveBeenCalledTimes(1);
  });

  it('al cerrar y volver a abrir se conservan la conversación y lo que se estaba escribiendo', async () => {
    const user = userEvent.setup();
    render(<ChatbotWidget />);
    await user.click(bubble());
    await user.click(screen.getByRole('button', { name: '¿Qué es Escala Pay?' }));
    await screen.findByText(reply.reply);
    await user.type(input(), 'borrador');

    await user.click(bubble());
    await user.click(bubble());

    expect(screen.getByText(reply.reply)).toBeInTheDocument();
    expect(input()).toHaveValue('borrador');
  });
});
