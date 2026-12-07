import type { Currency } from '../../../types';
import { formatRate } from '../../../lib/format';
import { formatVariation } from '../rateFormat';
import type { RateHistorySummary } from '../ratesHistory.api';

function variationColor(value: number): string {
  if (value > 0) return 'text-success';
  if (value < 0) return 'text-danger';
  return 'text-muted';
}

interface RateSummaryCardsProps {
  summary: RateHistorySummary;
  from: Currency;
  to: Currency;
}

/** Tarjetas con los indicadores del período. No recalcula nada: solo da formato. */
export function RateSummaryCards({ summary, from, to }: RateSummaryCardsProps) {
  const cards = [
    { label: 'Tasa inicial', value: formatRate(summary.initialRate) },
    { label: 'Tasa final', value: formatRate(summary.finalRate) },
    { label: 'Mínima', value: formatRate(summary.minRate) },
    { label: 'Máxima', value: formatRate(summary.maxRate) },
  ];

  return (
    <dl className="grid grid-cols-2 gap-3 sm:grid-cols-5">
      {cards.map(({ label, value }) => (
        <div key={label} className="rounded-xl border border-line bg-card p-4 shadow-sm">
          <dt className="text-xs text-muted">{label}</dt>
          <dd className="mt-1 text-lg font-semibold text-ink">
            {value} <span className="text-sm font-normal text-muted">{to}</span>
          </dd>
        </div>
      ))}
      <div className="col-span-2 rounded-xl border border-line bg-card p-4 shadow-sm sm:col-span-1">
        <dt className="text-xs text-muted">Variación del período</dt>
        <dd className={`mt-1 text-lg font-semibold ${variationColor(summary.variationPercentage)}`}>
          {formatVariation(summary.variationPercentage)}
        </dd>
        <dd className="sr-only">
          Variación de 1 {from} en {to}
        </dd>
      </div>
    </dl>
  );
}
