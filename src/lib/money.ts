import type { Money } from '../types';

/**
 * Aritmética de dinero SIN coma flotante: los montos se manejan como centavos enteros (bigint).
 * Solo para validar y simular; los cálculos reales (comisiones, conversiones) los hace el backend.
 */

const AMOUNT_REGEX = /^\d+(\.\d{1,2})?$/;

/** "100.5" → 10050n. Devuelve null si no es un monto válido (punto decimal, máx. 2 decimales). */
export function toCents(amount: Money): bigint | null {
  const value = amount.trim();
  if (!AMOUNT_REGEX.test(value)) return null;
  const [whole, decimals = ''] = value.split('.');
  return BigInt(whole + decimals.padEnd(2, '0'));
}

/** 10050n → "100.50" */
export function fromCents(cents: bigint): Money {
  const negative = cents < 0n;
  const digits = (negative ? -cents : cents).toString().padStart(3, '0');
  return `${negative ? '-' : ''}${digits.slice(0, -2)}.${digits.slice(-2)}`;
}
