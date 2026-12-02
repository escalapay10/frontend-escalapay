import type { Currency, Money } from '../../../types';
import { formatMoney } from '../../../lib/format';

// Tarjeta "Valor total estimado de tu wallet": la suma de los saldos expresada en las tres
// monedas, con el mismo peso visual (no hay una "principal": la app no sabe en qué país
// está el usuario). Solo muestra: las cuentas se hacen en walletTotal.ts. Es un ESTIMADO con
// las tasas de referencia del momento, no un saldo real del backend.

interface TotalValueCardProps {
  /** Total estimado en cada moneda como texto ("2128646.25"), o null si no se pudo calcular. */
  totals: Record<Currency, Money | null>;
  isLoading: boolean;
}

const LINES: { currency: Currency; label: string }[] = [
  { currency: 'ARS', label: 'Pesos argentinos' },
  { currency: 'USD', label: 'Dólares' },
  { currency: 'EUR', label: 'Euros' },
];

export function TotalValueCard({ totals, isLoading }: TotalValueCardProps) {
  const hasMissing = LINES.some(({ currency }) => totals[currency] === null);

  let caption = 'Estimado según las tasas de cambio de referencia.';
  if (isLoading) caption = 'Calculando…';
  else if (hasMissing) caption = 'No pudimos calcular el total en este momento.';

  return (
    <section
      aria-labelledby="total-title"
      className="flex h-full flex-col justify-between rounded-xl bg-brand-600 p-6 text-white shadow-sm"
    >
      <p id="total-title" className="text-sm font-medium text-brand-100">
        Valor total estimado de tu wallet
      </p>

      <ul className="mt-4 divide-y divide-white/20">
        {LINES.map(({ currency, label }) => {
          const amount = totals[currency];
          return (
            <li key={currency} className="py-3 first:pt-0 last:pb-0">
              <p className="text-xs text-brand-100">{label}</p>
              <p className="text-2xl font-semibold">
                {isLoading || amount === null ? '—' : formatMoney(amount, currency)}
              </p>
            </li>
          );
        })}
      </ul>

      <p className="mt-4 text-xs text-brand-100">{caption}</p>
    </section>
  );
}
