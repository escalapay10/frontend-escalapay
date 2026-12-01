import type { Currency, Money } from '../../../types';
import { formatMoney } from '../../../lib/format';

// Tarjeta "Valor total estimado de tu wallet": la suma de los saldos expresada en pesos
// (grande) y también en dólares y euros (chico). Solo muestra: las cuentas se hacen en
// walletTotal.ts. Es un ESTIMADO con las tasas de referencia del momento, no un saldo
// real del backend.

interface TotalValueCardProps {
  /** Total estimado en cada moneda como texto ("2128646.25"), o null si no se pudo calcular. */
  totals: Record<Currency, Money | null>;
  isLoading: boolean;
}

const SECONDARY: Currency[] = ['USD', 'EUR'];

export function TotalValueCard({ totals, isLoading }: TotalValueCardProps) {
  const main = totals.ARS;
  const secondary = SECONDARY.filter((currency) => totals[currency] !== null);

  let caption = 'Estimado según las tasas de cambio de referencia.';
  if (isLoading) caption = 'Calculando…';
  else if (main === null) caption = 'No pudimos calcular el total en este momento.';

  return (
    <div className="flex h-full flex-col justify-between rounded-xl bg-brand-600 p-6 text-white shadow-sm">
      <p className="text-sm font-medium text-brand-100">Valor total estimado de tu wallet</p>
      <p className="mt-3 text-3xl font-semibold">
        {main === null || isLoading ? '—' : formatMoney(main, 'ARS')}
      </p>

      {!isLoading && secondary.length > 0 && (
        <ul className="mt-2 space-y-1 text-sm text-brand-100">
          {secondary.map((currency) => (
            <li key={currency}>≈ {formatMoney(totals[currency] ?? '', currency)}</li>
          ))}
        </ul>
      )}

      <p className="mt-3 text-xs text-brand-100">{caption}</p>
    </div>
  );
}
