import { forwardRef } from 'react';
import { Button } from '../../../components/ui/Button';
import { formatExchangeRate, formatMoney } from '../../../lib/format';
import type { QuoteResponse } from '../../../types';

/** Nombre legible del proveedor que devolvió el backend. */
const PROVIDER_NAMES: Record<string, string> = {
  frankfurter: 'Frankfurter',
  'exchange-rate-api': 'ExchangeRate-API',
};

export interface QuoteSummaryProps {
  quote: QuoteResponse;
  secondsLeft: number;
  totalSeconds: number;
  isExpired: boolean;
  /** No sabemos si la confirmación se ejecutó (respuesta perdida): se ofrece reintentar con la misma clave */
  outcomeUnknown: boolean;
  isConfirming: boolean;
  isRequoting: boolean;
  onConfirm: () => void;
  onRequote: () => void;
}

function formatCountdown(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

/**
 * Detalle de la cotización: "Recibís" grande (lo primero que la persona quiere saber) y abajo
 * todo lo que devolvió el backend. El front no calcula nada: solo muestra.
 */
export const QuoteSummary = forwardRef<HTMLHeadingElement, QuoteSummaryProps>(function QuoteSummary(
  {
    quote,
    secondsLeft,
    totalSeconds,
    isExpired,
    outcomeUnknown,
    isConfirming,
    isRequoting,
    onConfirm,
    onRequote,
  },
  headingRef,
) {
  const { sourceCurrency: from, targetCurrency: to } = quote;
  // Con la respuesta perdida, el reintento usa la misma clave: el backend la reconoce
  // ANTES de mirar el vencimiento, así que se puede reintentar aunque haya vencido.
  const canConfirm = !isExpired || outcomeUnknown;
  const percent = totalSeconds > 0 ? (secondsLeft / totalSeconds) * 100 : 0;

  return (
    <section
      aria-labelledby="cotizacion-title"
      className="min-w-0 rounded-xl border border-line bg-card p-5 sm:p-6"
    >
      {/* flex-wrap: con letra grande en 320 px, la etiqueta baja a otra línea en vez de salirse */}
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <h2
          id="cotizacion-title"
          ref={headingRef}
          tabIndex={-1}
          className="text-lg font-semibold text-ink focus:outline-none"
        >
          Tu cotización
        </h2>
        {/* Tres estados: sin confirmar (respuesta perdida), vencida o vigente */}
        {outcomeUnknown ? (
          <span className="rounded-full border border-warning/30 bg-warning/5 px-3 py-1 text-xs font-semibold text-warning">
            Sin confirmar
          </span>
        ) : isExpired ? (
          <span className="rounded-full bg-surface px-3 py-1 text-xs font-semibold text-muted">
            Vencida
          </span>
        ) : (
          <span className="rounded-full border border-success/30 bg-success/5 px-3 py-1 text-xs font-semibold text-success">
            Vigente
          </span>
        )}
      </div>

      <div className={isExpired && !outcomeUnknown ? 'opacity-50' : ''}>
        <div className="mt-4 rounded-xl bg-brand-50 px-4 py-3">
          <p className="text-sm text-muted">
            {isExpired && !outcomeUnknown ? 'Recibías' : 'Recibís'}
          </p>
          <p className="text-2xl font-bold break-words text-brand-700 sm:text-3xl">
            {formatMoney(quote.targetAmount, to)}
          </p>
        </div>

        <dl className="mt-3 space-y-2 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-muted">Pagás (total)</dt>
            <dd className="font-semibold text-ink">{formatMoney(quote.sourceAmount, from)}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-muted">Comisión ({quote.feePercentage} %)</dt>
            <dd className="font-semibold text-ink">{formatMoney(quote.feeAmount, from)}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-muted">Se convierten</dt>
            <dd className="font-semibold text-ink">{formatMoney(quote.amountToConvert, from)}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-muted">Tasa de referencia</dt>
            <dd className="text-right font-semibold text-ink">
              1 {from} = {formatExchangeRate(quote.exchangeRate)} {to}
            </dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-muted">Proveedor</dt>
            <dd className="font-semibold text-ink">
              {PROVIDER_NAMES[quote.provider] ?? quote.provider}
            </dd>
          </div>
        </dl>
      </div>

      {/* Sin confirmar no se muestra la cuenta: el reintento no depende del vencimiento */}
      {!isExpired && !outcomeUnknown && (
        <div className="mt-4 flex items-center gap-3 text-sm text-muted">
          <span>
            Válida por{' '}
            <span className="font-semibold text-ink tabular-nums">
              {formatCountdown(secondsLeft)}
            </span>
          </span>
          <div
            className="h-1.5 flex-1 overflow-hidden rounded-full bg-brand-100"
            aria-hidden="true"
          >
            <div
              className="h-full rounded-full bg-brand-500 transition-[width] duration-1000 ease-linear"
              style={{ width: `${percent}%` }}
            />
          </div>
        </div>
      )}

      {isExpired && !outcomeUnknown && (
        <p
          role="status"
          className="mt-4 rounded-lg border border-warning/30 bg-warning/5 p-3 text-sm text-warning"
        >
          <span className="font-semibold">La cotización venció.</span> Las tasas cambian: pedí una
          nueva para ver el precio actualizado.
        </p>
      )}

      {canConfirm ? (
        <Button size="lg" className="mt-5 w-full" loading={isConfirming} onClick={onConfirm}>
          {outcomeUnknown ? 'Reintentar confirmación' : 'Confirmar compra'}
        </Button>
      ) : (
        <Button size="lg" className="mt-5 w-full" loading={isRequoting} onClick={onRequote}>
          Cotizar de nuevo
        </Button>
      )}
    </section>
  );
});
