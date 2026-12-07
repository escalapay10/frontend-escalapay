import { useState } from 'react';
import { ErrorMessage } from '../../../components/ui/ErrorMessage';
import { Select } from '../../../components/ui/Select';
import { Spinner } from '../../../components/ui/Spinner';
import { formatRate } from '../../../lib/format';
import type { Currency } from '../../../types';
import { useRate } from '../../wallet/useRate';
import { PeriodSelector, type PeriodOption } from '../components/PeriodSelector';
import { RateLineChart } from '../components/RateLineChart';
import { RateSummaryCards } from '../components/RateSummaryCards';
import { lastDaysRange, type DateRange } from '../dateRange';
import { useRatesHistory } from '../useRatesHistory';

// Pantalla Tasas (FE-6).
// - Tasa actual: GET /api/rates (mismo hook que el dashboard).
// - Gráfico y resumen: GET /api/rates/history con las fechas del período elegido.
// El análisis es informativo: para operar, Operaciones pide una cotización nueva.

const CURRENCIES: { code: Currency; label: string }[] = [
  { code: 'USD', label: 'Dólar (USD)' },
  { code: 'EUR', label: 'Euro (EUR)' },
  { code: 'ARS', label: 'Peso argentino (ARS)' },
];

export default function RatesPage() {
  const [from, setFrom] = useState<Currency>('USD');
  const [to, setTo] = useState<Currency>('ARS');
  const [period, setPeriod] = useState<PeriodOption>(30);
  const [customRange, setCustomRange] = useState<DateRange>(() => lastDaysRange(30));

  const range = period === 'custom' ? customRange : lastDaysRange(period);

  const { state: current, reload: reloadCurrent } = useRate(from, to);
  const { state: history, reload: reloadHistory } = useRatesHistory(from, to, range);

  // El back rechaza monedas iguales: si el usuario elige la misma, se intercambian.
  function changeFrom(value: Currency) {
    if (value === to) setTo(from);
    setFrom(value);
  }
  function changeTo(value: Currency) {
    if (value === from) setFrom(to);
    setTo(value);
  }
  function swap() {
    setFrom(to);
    setTo(from);
  }

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-2xl font-semibold text-ink">Tasas de cambio</h1>
        <p className="text-sm text-muted">
          Consultá la tasa actual y cómo cambió en el período que elijas.
        </p>
      </header>

      <section
        aria-labelledby="par-title"
        className="space-y-4 rounded-xl border border-line bg-card p-5 shadow-sm"
      >
        <h2 id="par-title" className="text-lg font-semibold text-ink">
          Par de monedas
        </h2>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <Select
              label="Desde"
              value={from}
              onChange={(e) => changeFrom(e.target.value as Currency)}
            >
              {CURRENCIES.map(({ code, label }) => (
                <option key={code} value={code}>
                  {label}
                </option>
              ))}
            </Select>
          </div>
          <button
            type="button"
            onClick={swap}
            aria-label="Invertir monedas"
            className="h-10 self-center rounded-lg border border-line px-3 text-ink hover:bg-surface sm:self-end"
          >
            ⇄
          </button>
          <div className="flex-1">
            <Select label="Hacia" value={to} onChange={(e) => changeTo(e.target.value as Currency)}>
              {CURRENCIES.map(({ code, label }) => (
                <option key={code} value={code}>
                  {label}
                </option>
              ))}
            </Select>
          </div>
        </div>

        <div className="rounded-lg bg-brand-50 px-4 py-3">
          {current.status === 'loading' && (
            <Spinner className="h-5 w-5 text-brand-600" label="Cargando tasa actual" />
          )}
          {current.status === 'error' && (
            <p className="flex items-center gap-2 text-sm text-muted">
              No pudimos cargar la tasa actual.
              <button
                type="button"
                onClick={reloadCurrent}
                className="font-medium text-brand-600 hover:text-brand-700"
              >
                Reintentar
              </button>
            </p>
          )}
          {current.status === 'success' && (
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="text-xl font-semibold text-brand-700">
                1 {from} = {formatRate(current.data.rate)} {to}
              </p>
              <p className="text-sm text-brand-700">
                Cotización actual · Fuente: {current.data.provider}
              </p>
            </div>
          )}
        </div>
      </section>

      <section
        aria-labelledby="historico-title"
        className="space-y-4 rounded-xl border border-line bg-card p-5 shadow-sm"
      >
        <h2 id="historico-title" className="text-lg font-semibold text-ink">
          Histórico de tasas
        </h2>

        <PeriodSelector
          selected={period}
          onSelectPreset={setPeriod}
          onApplyCustom={(newRange) => {
            setCustomRange(newRange);
            setPeriod('custom');
          }}
        />

        {history.status === 'loading' && (
          <div className="flex items-center gap-3 py-10 text-sm text-muted">
            <Spinner className="h-5 w-5 text-brand-600" label="Cargando historial" />
            Cargando el historial…
          </div>
        )}

        {history.status === 'error' && (
          <ErrorMessage title="No pudimos cargar el historial" onRetry={reloadHistory}>
            {history.message}
          </ErrorMessage>
        )}

        {history.status === 'empty' && (
          <p className="py-10 text-center text-sm text-muted">
            No hay datos disponibles para este período.
          </p>
        )}

        {history.status === 'success' && (
          <>
            <RateLineChart points={history.data.points} from={from} to={to} />
            <RateSummaryCards summary={history.data.summary} from={from} to={to} />
            <p className="text-xs text-muted">
              Datos diarios de {history.data.provider}. Es información histórica: para operar se usa
              una cotización nueva con la tasa actual.
            </p>
          </>
        )}
      </section>
    </div>
  );
}
