import { formatMoney } from '../../lib/format';
import { toCents } from '../../lib/money';
import type { Currency, Money, Transaction } from '../../types';

/**
 * Textos de Movimientos. El formato de plata y de fechas es el de lib/format.ts (formatMoney y
 * formatDate): acá solo va lo propio de esta pantalla. Nada de esto calcula dinero: solo muestra
 * lo que manda el backend.
 */

/** BUY es "Conversión" en pantalla: así se registran las conversiones entre monedas. */
const TYPE_LABELS: Record<string, string> = {
  DEPOSIT: 'Depósito',
  BUY: 'Conversión',
  WITHDRAWAL: 'Retiro',
};

const STATUS_LABELS: Record<string, string> = {
  COMPLETED: 'Completado',
  PENDING: 'Pendiente',
  FAILED: 'Fallido',
};

/** Recibe string (no el tipo estricto) a propósito: si el backend agrega un valor nuevo, no rompe. */
export function transactionTypeLabel(type: string): string {
  return TYPE_LABELS[type] ?? 'Movimiento';
}

export function transactionStatusLabel(status: string): string {
  return STATUS_LABELS[status] ?? 'Estado desconocido';
}

/** Un monto null (no aplica a ese tipo de movimiento) se muestra como "—", nunca como "null". */
function money(amount: Money | null, currency: Currency | null): string {
  if (amount === null || currency === null) return '—';
  return formatMoney(amount, currency);
}

/**
 * Importe principal según el tipo:
 * - DEPOSIT: entra plata → "+ US$ 1.000,00" (solo tiene destino).
 * - WITHDRAWAL: sale plata → "- US$ 50,00" (solo tiene origen).
 * - BUY (conversión): "US$ 100,00 → ARS 126.249,75" (origen y destino).
 */
export function transactionAmountText(transaction: Transaction): string {
  const source = money(transaction.sourceAmount, transaction.sourceCurrency);
  const target = money(transaction.targetAmount, transaction.targetCurrency);

  switch (transaction.type) {
    case 'DEPOSIT':
      return `+ ${target}`;
    case 'WITHDRAWAL':
      return `- ${source}`;
    case 'BUY':
      return `${source} → ${target}`;
    default:
      return '—';
  }
}

/**
 * Comisión en la moneda de origen, o null si no hubo (el backend manda "0.00" cuando no aplica).
 * Se compara en centavos enteros, no con Number, porque es plata.
 */
export function transactionFeeText(transaction: Transaction): string | null {
  const cents = toCents(String(transaction.feeAmount));
  if (cents === null || cents === 0n) return null;
  if (transaction.sourceCurrency === null) return null;
  return formatMoney(transaction.feeAmount, transaction.sourceCurrency);
}
