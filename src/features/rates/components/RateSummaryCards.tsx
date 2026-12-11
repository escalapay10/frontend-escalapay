import type { Currency } from '../../../types';
import { formatPairRate, formatVariation, variationColor } from '../rateFormat';
import type { RateHistorySummary } from '../ratesHistory.api';

interface RateSummaryCardsProps {
  summary: RateHistorySummary;
  from: Currency;
  to: Currency;
}

/** Tarjetas con los indicadores del período. No recalcula nada: solo da formato. */
export function RateSummaryCards({ summary, from, to }: RateSummaryCardsProps) {
  const cards = [
    { label: 'Tasa inicial', value: formatPairRate(summary.initialRate) },
    { label: 'Tasa final', value: formatPairRate(summary.finalRate) },
    { label: 'Mínima', value: formatPairRate(summary.minRate) },
    { label: 'Máxima', value: formatPairRate(summary.maxRate) },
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
