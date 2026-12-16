import type { Currency } from '../../../types';
import { formatMoney } from '../../../lib/format';
import { CURRENCY_STYLES } from '../currencyStyles';

// Tarjeta que muestra un saldo por moneda (USD/EUR/ARS). Sin lógica propia:
// recibe currency + amount (+ name opcional) y los formatea con formatMoney (con el código
// de la moneda: USD 1.000,00, EUR 0,00, ARS 0,00).
// Cada moneda tiene su color suave para reconocerla de un vistazo (ver currencyStyles.ts).
// Colores de marca/texto: tokens del equipo (styles/index.css).

interface BalanceCardProps {
  currency: Currency;
  amount: string | number;
  name?: string;
}

export function BalanceCard({ currency, amount, name }: BalanceCardProps) {
  const styles = CURRENCY_STYLES[currency];

  return (
    <div className={`rounded-xl border border-line p-4 shadow-sm ${styles.card}`}>
      <div className="flex items-center gap-3">
        <span
          className={`flex h-10 w-10 items-center justify-center rounded-full text-xs font-bold ${styles.badge}`}
        >
          {currency}
        </span>
        {name && <p className="text-sm text-muted">{name}</p>}
      </div>
      {/* Código de la moneda (USD, EUR, ARS) en lugar del símbolo, igual en las tres tarjetas.
          overflow-wrap: un monto muy largo corta de línea en vez de salirse de la tarjeta */}
      <p className="mt-4 text-2xl font-semibold text-ink [overflow-wrap:anywhere]">
        {formatMoney(amount, currency, { code: true })}
      </p>
    </div>
  );
}
