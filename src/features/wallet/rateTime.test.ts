import { describe, expect, it } from 'vitest';
import { agoText, minutesAgo } from './rateTime';

const respondedAt = '2026-11-30T21:00:00.000Z';
const at = (iso: string) => new Date(iso).getTime();

describe('minutesAgo / agoText', () => {
  it('cuenta minutos enteros desde que respondió el back', () => {
    expect(minutesAgo(respondedAt, at('2026-11-30T21:05:59.000Z'))).toBe(5);
    expect(agoText(respondedAt, at('2026-11-30T21:05:00.000Z'))).toBe('consultado hace 5 min');
  });

  it('menos de un minuto se muestra como "hace instantes"', () => {
    expect(agoText(respondedAt, at('2026-11-30T21:00:30.000Z'))).toBe('consultado hace instantes');
  });

  it('si el reloj del usuario va atrasado (resultado negativo) también dice "hace instantes"', () => {
    expect(agoText(respondedAt, at('2026-11-30T20:58:00.000Z'))).toBe('consultado hace instantes');
  });

  it('una fecha inválida no muestra "NaN"', () => {
    expect(agoText('no-es-una-fecha', Date.now())).toBe('sin fecha de consulta');
  });
});
