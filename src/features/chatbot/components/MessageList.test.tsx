import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { ChatMessage } from '../chatbot.hooks';
import { MessageList } from './MessageList';

const MESSAGES: ChatMessage[] = [
  { id: '1', role: 'user', text: '¿Qué es Escala Pay?' },
  { id: '2', role: 'assistant', text: 'Una billetera multimoneda.', provider: 'gemini' },
  { id: '3', role: 'error', text: 'El asistente no está disponible en este momento.' },
];

describe('MessageList', () => {
  it('es una región "log" con nombre, para que el lector de pantalla anuncie los mensajes nuevos', () => {
    render(<MessageList messages={[]} isSending={false} />);
    expect(screen.getByRole('log', { name: 'Conversación con el asistente' })).toBeInTheDocument();
  });

  it('muestra cada mensaje con su texto y dice quién habla con texto, no solo con el lado o el color', () => {
    render(<MessageList messages={MESSAGES} isSending={false} />);

    expect(screen.getByText('¿Qué es Escala Pay?')).toBeInTheDocument();
    expect(screen.getByText('Una billetera multimoneda.')).toBeInTheDocument();
    expect(
      screen.getByText('El asistente no está disponible en este momento.'),
    ).toBeInTheDocument();

    // Prefijos ocultos a la vista (sr-only) pero presentes para los lectores de pantalla.
    expect(screen.getByText('Vos:')).toBeInTheDocument();
    expect(screen.getByText('Asistente:')).toBeInTheDocument();
    expect(screen.getByText('Aviso:')).toBeInTheDocument();
  });

  it('el texto del asistente se muestra como TEXTO: un <img onerror> no se convierte en HTML', () => {
    const attack = '<img src="x" onerror="alert(1)"><script>alert(2)</script>';
    const { container } = render(
      <MessageList
        messages={[{ id: '1', role: 'assistant', text: attack, provider: 'openrouter' }]}
        isSending={false}
      />,
    );

    expect(screen.getByText(attack)).toBeInTheDocument();
    expect(container.querySelector('img')).toBeNull();
    expect(container.querySelector('script')).toBeNull();
  });

  it('mientras espera la respuesta muestra "Escribiendo…"', () => {
    const { rerender } = render(<MessageList messages={MESSAGES} isSending />);
    expect(screen.getByText('Escribiendo…')).toBeInTheDocument();

    rerender(<MessageList messages={MESSAGES} isSending={false} />);
    expect(screen.queryByText('Escribiendo…')).not.toBeInTheDocument();
  });
});
