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
      className="flex h-full min-w-0 flex-col justify-between rounded-xl bg-brand-600 p-5 text-white shadow-sm sm:p-6"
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
              {/* En celular el monto va un poco más chico para que ARS 1.050.000,00 entre entero aun
                  con letra grande; solo un monto enorme cortaría de línea, nunca se sale */}
              <p className="text-lg font-semibold [overflow-wrap:anywhere] sm:text-2xl">
                {isLoading || amount === null ? '—' : formatMoney(amount, currency, { code: true })}
              </p>
            </li>
          );
        })}
      </ul>

      <p className="mt-4 text-xs text-brand-100">{caption}</p>
    </section>
  );
}
