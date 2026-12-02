import type { Currency, Money } from '../../types';

// Valor total estimado de la wallet, expresado en ARS, USD o EUR.
// ⚠️ PARTE CRÍTICA (es una cuenta con plata): se hace con enteros (BigInt) y NO con
// Number/float. Los montos llegan como string ("1240.50") y se pasan a centavos enteros.
// Es solo para MOSTRAR un estimado: no cambia lo que manda ni recibe el backend (los
// montos siguen siendo string en el contrato) y el backend sigue validando las operaciones.

/** Las tasas llegan como number (contrato con el back); se escalan a entero con 6 decimales. */
const RATE_SCALE = 1_000_000;
const RATE_SCALE_BIG = BigInt(RATE_SCALE);

/** "1240.50" → 124050n. Devuelve null si no es un monto válido (o es negativo). */
export function toCents(amount: Money): bigint | null {
  const match = /^(\d+)(?:\.(\d+))?$/.exec(amount.trim());
  if (!match) return null;
  const whole = match[1];
  // Dos decimales: se completa con ceros ("5" → "50") o se descarta lo que sobre.
  const decimals = (match[2] ?? '').padEnd(2, '0').slice(0, 2);
  return BigInt(whole) * 100n + BigInt(decimals);
}

/** 124050n → "1240.50" (texto, listo para formatMoney). */
export function centsToAmount(cents: bigint): Money {
  const whole = cents / 100n;
  const decimals = (cents % 100n).toString().padStart(2, '0');
  return `${whole}.${decimals}`;
}

interface BalanceInput {
  code: Currency;
  amount: Money;
}

/** Cuántos pesos vale 1 USD y 1 EUR (tasas USD→ARS y EUR→ARS del back). */
export type RatesToArs = Partial<Record<'USD' | 'EUR', number>>;

/** Tasa hacia ARS escalada a entero, o null si no hay tasa o no es válida. */
function scaledRateToArs(currency: Currency, rates: RatesToArs): bigint | null {
  if (currency === 'ARS') return RATE_SCALE_BIG; // 1 peso = 1 peso
  const rate = rates[currency];
  if (rate === undefined || !Number.isFinite(rate) || rate <= 0) return null;
  return BigInt(Math.round(rate * RATE_SCALE));
}

/**
 * Suma todos los saldos y los expresa en la moneda `target`.
 * Cada saldo se pasa a pesos (centavos × tasa) SIN redondear, se suman, y recién al final
 * se divide por la tasa de la moneda destino: un solo redondeo, no uno por saldo.
 * Devuelve null (= "no se puede estimar") si:
 * - algún monto no es válido, o
 * - un saldo con fondos no tiene tasa, o la moneda destino no tiene tasa
 *   (un saldo en 0 no necesita tasa).
 * Nunca asume una tasa: mejor mostrar "—" que un total inventado.
 */
export function estimateTotal(
  balances: BalanceInput[],
  rates: RatesToArs,
  target: Currency,
): Money | null {
  const targetRate = scaledRateToArs(target, rates);
  if (targetRate === null) return null;

  let totalInScaledArsCents = 0n;

  for (const { code, amount } of balances) {
    const cents = toCents(amount);
    if (cents === null) return null;
    if (cents === 0n) continue;

    const rate = scaledRateToArs(code, rates);
    if (rate === null) return null;

    totalInScaledArsCents += cents * rate;
  }

  // Se suma media unidad antes de dividir para redondear al centavo más cercano (no truncar).
  return centsToAmount((totalInScaledArsCents + targetRate / 2n) / targetRate);
}
