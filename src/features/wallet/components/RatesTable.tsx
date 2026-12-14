import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Currency, Rate } from '../../../types';
import { formatRate } from '../../../lib/format';
import { Spinner } from '../../../components/ui/Spinner';
import { CURRENCY_STYLES } from '../currencyStyles';
import { AGO_REFRESH_MS, agoText } from '../rateTime';
import type { RateState } from '../useRate';

// Bloque único de tasas del dashboard. Cada fila se lee como una frase: "1 USD equivale a
// 1.275,0000 ARS", con un círculo del color de la moneda de origen. Cada fila tiene su
// propio estado: si una tasa falla, la otra se sigue viendo y esa fila se reintenta sola.
// Abajo: una franja con cuándo se consultó el dato y de qué proveedor, y el botón que lleva
// a Operaciones para cotizar de verdad.

export interface RateRow {
  from: Currency;
  to: Currency;
  state: RateState;
  onRetry: () => void;
}

/** Primera tasa que ya llegó: de ahí salen el proveedor y el "hace X min" del pie. */
function firstLoaded(rows: RateRow[]): Rate | undefined {
  for (const { state } of rows) {
    if (state.status === 'success') return state.data;
  }
  return undefined;
}

export function RatesTable({ rows }: { rows: RateRow[] }) {
  // React solo redibuja cuando cambia un estado o una prop: que pase el tiempo no cuenta.
  // Guardamos "ahora" en un estado y lo actualizamos cada minuto para que el texto suba solo.
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), AGO_REFRESH_MS);
    return () => clearInterval(id); // al salir de la pantalla se frena el reloj
  }, []);

  const reference = firstLoaded(rows);

  return (
    // flex-wrap en las filas: con letra grande, el valor y la fuente bajan de línea en vez de salirse
    <div className="overflow-hidden rounded-xl border border-line bg-card shadow-sm">
      <ul className="divide-y divide-line">
        {rows.map(({ from, to, state, onRetry }) => (
          <li
            key={`${from}-${to}`}
            className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-5 py-4"
          >
            <span className="flex items-center gap-3 text-sm text-muted">
              <span
                aria-hidden="true"
                className={`flex h-9 w-9 items-center justify-center rounded-full ${CURRENCY_STYLES[from].badge}`}
              >
                <span className={`h-3 w-3 rounded-full ${CURRENCY_STYLES[from].dot}`} />
              </span>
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
              <span className="text-lg font-semibold text-ink">
                {formatRate(state.data.rate)} {to}
              </span>
            )}
          </li>
        ))}
      </ul>

      <div className="space-y-3 border-t border-line p-5">
        {reference && (
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-lg bg-brand-50 px-3 py-2 text-sm text-brand-700">
            <span className="flex items-center gap-2 first-letter:uppercase">
              <span aria-hidden="true" className="h-2 w-2 rounded-full bg-emerald-500" />
              {agoText(reference.respondedAt, now)}
            </span>
            <span className="font-medium">Fuente: {reference.provider}</span>
          </div>
        )}
        <Link
          to="/operations?tab=comprar"
          className="block rounded-lg bg-brand-600 px-4 py-3 text-center text-sm font-semibold text-white transition-colors hover:bg-brand-700"
        >
          Cotizar ahora
        </Link>
      </div>
    </div>
  );
}
