import { formatDate } from '../../../lib/format';
import type { Transaction } from '../../../types';
import {
  transactionAmountText,
  transactionCurrencyText,
  transactionFeeText,
  transactionStatusLabel,
  transactionTypeLabel,
} from '../transactionFormat';

interface TransactionItemProps {
  transaction: Transaction;
}

// El color del monto depende del tipo: entra plata (verde), sale plata (rojo) o se cambia de
// moneda (neutro). Un tipo que no conocemos queda neutro. El color NO es lo único que informa:
// el signo +/- del monto y el nombre del concepto dicen lo mismo con texto.
const AMOUNT_COLOR: Record<string, string> = {
  DEPOSIT: 'text-success',
  WITHDRAWAL: 'text-danger',
  BUY: 'text-ink',
};

// Mismo criterio para el estado: una "etiqueta" con fondo suave del mismo color del texto.
const STATUS_STYLE: Record<string, string> = {
  COMPLETED: 'bg-success/10 text-success',
  PENDING: 'bg-warning/10 text-warning',
  FAILED: 'bg-danger/10 text-danger',
};

// Íconos del concepto. Son decorativos (aria-hidden): el texto "Depósito" ya lo dice.
const ICON_PATH: Record<string, string> = {
  DEPOSIT: 'M12 5v14m0 0-5-5m5 5 5-5', // flecha hacia abajo: entra plata
  WITHDRAWAL: 'M12 19V5m0 0-5 5m5-5 5 5', // flecha hacia arriba: sale plata
  BUY: 'M7 7h11m0 0-3-3m3 3-3 3M17 17H6m0 0 3-3m-3 3 3 3', // dos flechas: conversión
};

function TypeIcon({ type }: { type: string }) {
  return (
    <span
      aria-hidden="true"
      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-100 text-brand-600"
    >
      <svg
        viewBox="0 0 24 24"
        className="h-4 w-4"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d={ICON_PATH[type] ?? ICON_PATH.BUY} />
      </svg>
    </span>
  );
}

/**
 * Una fila de la lista de movimientos. Va dentro de un <ul> (lo pone TransactionsPage).
 *
 * Pantalla ancha (md): una sola fila con 5 columnas: fecha, concepto, moneda, monto, estado.
 * Los anchos tienen que ser los mismos que los de la fila de títulos de TransactionsPage.
 * Celular (es el uso principal): 2 columnas y 3 renglones, cada dato con su lugar y sin que
 * nada se pise:
 *   1) concepto            | estado
 *   2) monto (y comisión)  | moneda
 *   3) fecha
 * El concepto y el monto nunca comparten renglón: así el concepto no se corta ("Co…") aunque
 * el monto sea largo. La columna derecha se ajusta a su contenido y la izquierda toma el resto
 * (`minmax(0,1fr)` deja que el texto largo se achique en vez de empujar a su vecino). Si un
 * monto es muy largo, se parte en dos líneas en lugar de salirse de la tarjeta.
 * El orden del HTML es el de la pantalla ancha; en celular `order-*` lo reacomoda.
 */
export function TransactionItem({ transaction }: TransactionItemProps) {
  const fee = transactionFeeText(transaction);

  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 px-4 py-3 md:grid-cols-[10rem_1fr_7rem_10rem_8rem] md:gap-x-4">
      <p className="order-5 col-span-2 text-sm text-muted md:order-none md:col-span-1 md:text-ink">
        {formatDate(transaction.createdAt, { withTime: true })}
      </p>

      <div className="order-1 flex min-w-0 items-center gap-3 md:order-none">
        <TypeIcon type={transaction.type} />
        <p className="truncate font-medium text-ink">{transactionTypeLabel(transaction.type)}</p>
      </div>

      <p className="order-4 text-right text-sm text-muted md:order-none md:text-left md:text-ink">
        {transactionCurrencyText(transaction)}
      </p>

      <div className="order-3 min-w-0 md:order-none md:text-right">
        <p className={`font-semibold ${AMOUNT_COLOR[transaction.type] ?? 'text-ink'}`}>
          {transactionAmountText(transaction)}
        </p>
        {fee !== null && <p className="text-xs text-muted">Comisión {fee}</p>}
      </div>

      <p className="order-2 justify-self-end md:order-none">
        <span
          className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
            STATUS_STYLE[transaction.status] ?? 'bg-line text-muted'
          }`}
        >
          {transactionStatusLabel(transaction.status)}
        </span>
      </p>
    </li>
  );
}
