import { formatDate } from '../../../lib/format';
import type { Transaction } from '../../../types';
import {
  transactionAmountText,
  transactionFeeText,
  transactionStatusLabel,
  transactionTypeLabel,
} from '../transactionFormat';

interface TransactionItemProps {
  transaction: Transaction;
}

/** Una fila de la lista de movimientos. Va dentro de un <ul> (lo pone TransactionsPage). */
export function TransactionItem({ transaction }: TransactionItemProps) {
  const fee = transactionFeeText(transaction);

  return (
    <li className="flex items-start justify-between gap-4 rounded-lg border border-line bg-card p-4">
      <div className="min-w-0">
        <p className="font-medium text-ink">{transactionTypeLabel(transaction.type)}</p>
        <p className="text-sm text-muted">{formatDate(transaction.createdAt, { withTime: true })}</p>
      </div>

      <div className="text-right">
        <p className="font-medium text-ink">{transactionAmountText(transaction)}</p>
        <p className="text-sm text-muted">
          {transactionStatusLabel(transaction.status)}
          {fee !== null && ` · Comisión ${fee}`}
        </p>
      </div>
    </li>
  );
}
