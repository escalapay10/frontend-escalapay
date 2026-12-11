import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { checkChatMessage } from '../messageValidation';
import { FaqList } from './FaqList';

/** Las 10 preguntas de la sección 7 del contrato del chat, tal cual. */
const CONTRACT_FAQ = [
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

describe('FaqList', () => {
  it('muestra las 10 preguntas frecuentes del contrato, en ese orden', () => {
    render(<FaqList onSelect={vi.fn()} />);
    const buttons = screen.getAllByRole('button');
    expect(buttons.map((button) => button.textContent)).toEqual(CONTRACT_FAQ);
  });

  it('tocar una pregunta avisa cuál fue, con el texto exacto', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(<FaqList onSelect={onSelect} />);

    await user.click(screen.getByRole('button', { name: '¿Qué es una cotización?' }));

    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenCalledWith('¿Qué es una cotización?');
  });

  it('con `disabled` ningún botón responde', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(<FaqList onSelect={onSelect} disabled />);

    for (const button of screen.getAllByRole('button')) expect(button).toBeDisabled();
    await user.click(screen.getByRole('button', { name: '¿Qué monedas puedo utilizar?' }));
    expect(onSelect).not.toHaveBeenCalled();
  });

  it('todas las preguntas pasan la validación del mensaje, así que siempre se pueden enviar', () => {
    render(<FaqList onSelect={vi.fn()} />);
    for (const button of screen.getAllByRole('button')) {
      expect(checkChatMessage(button.textContent ?? '').ok, button.textContent ?? '').toBe(true);
    }
  });
});
