import { describe, expect, it } from 'vitest';
import { checkChatMessage, MESSAGE_MAX_LENGTH } from './messageValidation';

describe('checkChatMessage', () => {
  it('acepta un mensaje normal y lo devuelve sin espacios al inicio ni al final', () => {
    expect(checkChatMessage('¿Cómo funciona Escala Pay?')).toEqual({
      ok: true,
      text: '¿Cómo funciona Escala Pay?',
    });
    expect(checkChatMessage('   hola   ')).toEqual({ ok: true, text: 'hola' });
  });

  it('no toca los espacios del medio', () => {
    expect(checkChatMessage('  mi   saldo  ')).toEqual({ ok: true, text: 'mi   saldo' });
  });

  it('rechaza un mensaje vacío o hecho solo de espacios y saltos de línea', () => {
    for (const input of ['', '   ', '\n', ' \t \n ']) {
      expect(checkChatMessage(input), JSON.stringify(input)).toEqual({
        ok: false,
        error: 'Escribí un mensaje.',
      });
    }
  });

  it('acepta justo 250 caracteres y rechaza 251', () => {
    expect(checkChatMessage('a'.repeat(MESSAGE_MAX_LENGTH))).toMatchObject({ ok: true });
    expect(checkChatMessage('a'.repeat(MESSAGE_MAX_LENGTH + 1))).toEqual({
      ok: false,
      error: 'El mensaje no puede superar los 250 caracteres.',
    });
  });

  it('cuenta el largo DESPUÉS de recortar: los espacios de los bordes no suman', () => {
    const text = 'a'.repeat(MESSAGE_MAX_LENGTH);
    expect(checkChatMessage(`   ${text}   `)).toEqual({ ok: true, text });
  });
});
