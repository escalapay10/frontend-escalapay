import { formatAmount, formatMoney } from '../../lib/format';
import { toCents } from '../../lib/money';
import type { Currency, Money, Transaction } from '../../types';

/**
 * Textos de Movimientos. El formato de plata y de fechas es el de lib/format.ts (formatMoney y
 * formatDate): acá solo va lo propio de esta pantalla. Nada de esto calcula dinero: solo muestra
 * lo que manda el backend.
 */

/** BUY es "Compra" en pantalla: igual que en Operaciones ("Comprar divisas", "Compra realizada"). */
const TYPE_LABELS: Record<string, string> = {
  DEPOSIT: 'Depósito',
  BUY: 'Compra',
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
function amountOnly(amount: Money | null): string {
  return amount === null ? '—' : formatAmount(amount);
}

/** Una moneda null (no aplica a ese tipo de movimiento) también se muestra como "—". */
function currencyOnly(currency: Currency | null): string {
  return currency ?? '—';
}

/**
 * Importe principal según el tipo, SOLO el número (la moneda va en su propia columna,
 * ver transactionCurrencyText):
 * - DEPOSIT: entra plata → "+ 1.000,00" (solo tiene destino).
 * - WITHDRAWAL: sale plata → "- 50,00" (solo tiene origen).
 * - BUY (conversión): "100,00 → 126.249,75" (origen y destino).
 */
export function transactionAmountText(transaction: Transaction): string {
  const source = amountOnly(transaction.sourceAmount);
  const target = amountOnly(transaction.targetAmount);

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
 * Moneda del importe principal, en el mismo orden que transactionAmountText:
 * - DEPOSIT: la de destino ("USD").
 * - WITHDRAWAL: la de origen ("USD").
 * - BUY (conversión): origen y destino ("USD → ARS").
 */
export function transactionCurrencyText(transaction: Transaction): string {
  switch (transaction.type) {
    case 'DEPOSIT':
      return currencyOnly(transaction.targetCurrency);
    case 'WITHDRAWAL':
      return currencyOnly(transaction.sourceCurrency);
    case 'BUY':
      return `${currencyOnly(transaction.sourceCurrency)} → ${currencyOnly(transaction.targetCurrency)}`;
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
