import type { Currency } from '../../../types';
import { formatRate } from '../../../lib/format';
import { Spinner } from '../../../components/ui/Spinner';
import { CURRENCY_STYLES } from '../currencyStyles';
import type { RateState } from '../useRate';

// Lista de tasas de referencia. Cada fila se lee como una frase: "1 EUR equivale a
// 1.755,1100 ARS", con un punto del color de la moneda de origen. Cada fila tiene su propio
// estado: si una tasa falla, las demás se siguen viendo y esa fila se puede reintentar sola.

export interface RateRow {
  from: Currency;
  to: Currency;
  state: RateState;
  onRetry: () => void;
}

export function RatesTable({ rows }: { rows: RateRow[] }) {
  return (
    <ul className="divide-y divide-line rounded-xl border border-line bg-card shadow-sm">
      {rows.map(({ from, to, state, onRetry }) => (
        <li key={`${from}-${to}`} className="flex items-center justify-between gap-3 px-4 py-3">
          <span className="flex items-center gap-3 text-sm text-muted">
            <span
              aria-hidden="true"
              className={`h-3 w-3 rounded-full ${CURRENCY_STYLES[from].dot}`}
            />
            1 {from} equivale a
          </span>

          {state.status === 'loading' && (
            <Spinner className="h-4 w-4 text-brand-600" label={`Cargando ${from}/${to}`} />
          )}

          {state.status === 'error' && (
            <span className="flex items-center gap-2 text-sm text-muted">
              No disponible
              <button
                type="button"
                onClick={onRetry}
                aria-label={`Reintentar ${from}/${to}`}
                className="font-medium text-brand-600 hover:text-brand-700"
              >
                Reintentar
              </button>
            </span>
          )}

          {state.status === 'success' && (
            <span className="text-sm font-semibold text-ink">
              {formatRate(state.data.rate)} {to}
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}
