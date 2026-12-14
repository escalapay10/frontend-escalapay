import type { Money } from '../../types';
import { toCents } from '../../lib/money';

export type AmountParseResult = { ok: true; amount: Money } | { ok: false; message: string };

/**
 * Convierte lo que escribe la persona al formato que exige la API: punto decimal,
 * máx. 2 decimales, sin separador de miles. En Argentina se escribe con coma ("1500,50"),
 * así que la coma se acepta y se convierte. El resultado siempre lleva 2 decimales ("100" → "100.00").
 */
export function parseAmountInput(input: string): AmountParseResult {
  const text = input.trim().replace(',', '.');
  if (!text) return { ok: false, message: 'Ingresá un monto.' };

  const match = /^(\d{1,16})(?:\.(\d{1,2}))?$/.exec(text);
  if (!match) {
    return {
      ok: false,
      message:
        'Ingresá un monto válido: solo números, hasta 2 decimales y sin separador de miles (por ejemplo 1500,50).',
    };
  }

  const whole = match[1].replace(/^0+(?=\d)/, '');
  const amount = `${whole}.${(match[2] ?? '').padEnd(2, '0')}`;
  if (toCents(amount) === 0n) {
    return { ok: false, message: 'El monto tiene que ser mayor a cero.' };
  }
  return { ok: true, amount };
}
