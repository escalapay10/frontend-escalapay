import { useEffect, useState } from 'react';
import { ROTATION_MS, SHOWCASE_EXAMPLES } from './showcaseExamples';

const QUOTE_SECONDS = 60;

function prefersReducedMotion(): boolean {
  return typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
    : false;
}

/**
 * Tarjeta "Cotización en vivo" del Home: muestra en 3 segundos qué hace distinta a la app
 * (ves tasa, comisión y total antes de confirmar). Si la persona pidió menos movimiento
 * en su sistema, queda quieta en el primer ejemplo (accesibilidad).
 */
export function QuoteShowcase() {
  const [index, setIndex] = useState(0);
  const [seconds, setSeconds] = useState(QUOTE_SECONDS);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    const rotate = window.setInterval(() => {
      setIndex((current) => (current + 1) % SHOWCASE_EXAMPLES.length);
      setSeconds(QUOTE_SECONDS);
    }, ROTATION_MS);
    const tick = window.setInterval(() => {
      setSeconds((current) => (current > 1 ? current - 1 : QUOTE_SECONDS));
    }, 1000);
    return () => {
      window.clearInterval(rotate);
      window.clearInterval(tick);
    };
  }, []);

  const example = SHOWCASE_EXAMPLES[index];
  const timeLabel = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

  return (
    <figure className="w-full max-w-md rounded-2xl border border-line bg-card p-5 shadow-lg shadow-brand-900/10 sm:p-6">
      <figcaption className="mb-3 flex items-center justify-between gap-3">
        <span className="font-semibold text-ink">Cotización en vivo</span>
        <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">
          Ejemplo
        </span>
      </figcaption>

      <div aria-live="off" data-testid="quote-showcase">
        <div className="flex items-center justify-between rounded-xl bg-brand-50 px-4 py-3">
          <span className="text-muted">Pagás</span>
          <span className="text-xl font-bold text-ink sm:text-2xl">{example.pay}</span>
        </div>
        <p aria-hidden="true" className="my-1 text-center text-brand-500">
          ↓
        </p>
        <div className="flex items-center justify-between rounded-xl bg-brand-700 px-4 py-3 text-white">
          <span className="text-brand-100">Recibís</span>
          <span className="text-xl font-bold sm:text-2xl">{example.get}</span>
        </div>

        <dl className="mt-3 space-y-1 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted">Tasa</dt>
            <dd className="font-semibold text-ink">{example.rate}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted">Comisión (1 %)</dt>
            <dd className="font-semibold text-ink">{example.fee}</dd>
          </div>
        </dl>
      </div>

      <div className="mt-4 flex items-center gap-3 text-sm text-muted">
        <span>
          Válida por <span className="font-semibold text-ink tabular-nums">{timeLabel}</span>
        </span>
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-brand-100" aria-hidden="true">
          <div
            className="h-full rounded-full bg-brand-500 transition-[width] duration-1000 ease-linear"
            style={{ width: `${(seconds / QUOTE_SECONDS) * 100}%` }}
          />
        </div>
      </div>
    </figure>
  );
}
