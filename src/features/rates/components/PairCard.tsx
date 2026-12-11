import { CurrencyFlag } from '../../../components/ui/CurrencyFlag';
import type { Currency } from '../../../types';
import { useRate } from '../../wallet/useRate';
import type { DateRange } from '../dateRange';
import { formatPairRate, formatVariation, variationColor } from '../rateFormat';
import { useRatesHistory } from '../useRatesHistory';

interface PairCardProps {
  from: Currency;
  to: Currency;
  /** Período elegido en la pantalla: la insignia muestra la variación de ese período. */
  range: DateRange;
  selected: boolean;
  onSelect: (from: Currency, to: Currency) => void;
}

/**
 * Tarjeta de un par de monedas: banderas, tasa actual e insignia con la variación del período.
 * Es un botón: al tocarla, la pantalla pasa a mostrar ese par en el gráfico.
 * Pide sus propios datos (GET /api/rates y GET /api/rates/history), no recalcula nada.
 */
export function PairCard({ from, to, range, selected, onSelect }: PairCardProps) {
  const { state: rate } = useRate(from, to);
  const { state: history } = useRatesHistory(from, to, range);

  const badge = (() => {
    if (history.status === 'loading') {
      return { text: '…', color: 'text-muted' };
    }
    if (history.status !== 'success') {
      // Sin datos o con error: no se inventa un número.
      return { text: '—', color: 'text-muted' };
    }
    const value = history.data.summary.variationPercentage;
    return { text: formatVariation(value), color: variationColor(value) };
  })();

  let rateText = '—'; // error: no se inventa un número
  if (rate.status === 'loading') rateText = '…';
  if (rate.status === 'success') rateText = formatPairRate(rate.data.rate);

  return (
    <button
      type="button"
      onClick={() => onSelect(from, to)}
      aria-pressed={selected}
      // min-w-0: la tarjeta es hija de una grilla; sin esto no se puede achicar por debajo de su
      // contenido y a 320 px se sale de la pantalla.
      className={`flex min-w-0 flex-col gap-3 rounded-xl border p-4 text-left shadow-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 ${
        selected ? 'border-brand-500 bg-brand-50' : 'border-line bg-card hover:bg-surface'
      }`}
    >
      <span className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-2 text-sm font-medium text-ink">
          <CurrencyFlag currency={from} />
          <span aria-hidden="true">→</span>
          <CurrencyFlag currency={to} />
          <span>
            {from} <span aria-hidden="true">→</span>
            <span className="sr-only"> a</span> {to}
          </span>
        </span>
        <span
          className={`rounded-full bg-surface px-2 py-0.5 text-xs font-semibold ${badge.color}`}
          data-testid="pair-badge"
        >
          {badge.text}
        </span>
      </span>

      <span className="text-xl font-semibold text-ink">{rateText}</span>
    </button>
  );
}
