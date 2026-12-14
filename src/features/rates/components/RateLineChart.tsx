import { useId, useState } from 'react';
import type { KeyboardEvent, PointerEvent } from 'react';
import type { Currency } from '../../../types';
import {
  formatPairRate,
  formatPointDate,
  formatVariation,
  percentChange,
  variationColor,
} from '../rateFormat';
import type { RatePoint } from '../ratesHistory.api';

// Gráfico de líneas hecho con SVG, sin librerías. Las coordenadas se calculan en un
// lienzo fijo de 600 x 240 (viewBox) y el navegador lo escala al ancho disponible.
const WIDTH = 600;
const HEIGHT = 240;
const PAD = { top: 16, right: 16, bottom: 28, left: 64 };

interface RateLineChartProps {
  points: RatePoint[];
  from: Currency;
  to: Currency;
}

/**
 * Se usa solo en el estado success del hook: `points` siempre trae al menos un punto.
 * Es interactivo: con mouse, dedo o flechas del teclado se elige un punto y la caja de arriba
 * muestra su fecha, su tasa y cuánto cambió respecto del dato anterior.
 */
export function RateLineChart({ points, from, to }: RateLineChartProps) {
  const gradientId = `rate-area-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  // null = el usuario no eligió nada: la caja muestra el último dato.
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  // Eje X: posición según la fecha real (si falta un día, queda el hueco).
  const times = points.map((p) => Date.parse(`${p.date}T00:00:00Z`));
  const firstTime = times[0];
  const timeSpan = times[times.length - 1] - firstTime;

  // Eje Y: entre la tasa mínima y la máxima, con un 10 % de aire arriba y abajo.
  const rates = points.map((p) => p.rate);
  const minRate = Math.min(...rates);
  const maxRate = Math.max(...rates);
  const span = maxRate - minRate || Math.abs(maxRate) * 0.01 || 1;
  const bottom = minRate - span * 0.1;
  const top = maxRate + span * 0.1;

  const innerWidth = WIDTH - PAD.left - PAD.right;
  const innerHeight = HEIGHT - PAD.top - PAD.bottom;

  const x = (time: number) =>
    PAD.left + (timeSpan === 0 ? innerWidth / 2 : ((time - firstTime) / timeSpan) * innerWidth);
  const y = (rate: number) => PAD.top + ((top - rate) / (top - bottom)) * innerHeight;

  const coords = points.map((p, i) => ({ x: x(times[i]), y: y(p.rate), point: p }));
  const line = coords
    .map((c, i) => `${i === 0 ? 'M' : 'L'}${c.x.toFixed(1)},${c.y.toFixed(1)}`)
    .join(' ');
  const baseline = PAD.top + innerHeight;
  const area =
    coords.length > 1
      ? `${line} L${coords[coords.length - 1].x.toFixed(1)},${baseline} L${coords[0].x.toFixed(1)},${baseline} Z`
      : '';
  const last = coords[coords.length - 1];

  // Punto que se está mostrando. El Math.min evita un índice fuera de rango si cambian los datos.
  const lastIndex = points.length - 1;
  const current = Math.min(activeIndex ?? lastIndex, lastIndex);
  const selected = coords[current];
  const previous = current > 0 ? points[current - 1] : null;
  const change = previous ? percentChange(previous.rate, selected.point.rate) : null;
  const changeText =
    previous && change !== null
      ? `${formatVariation(change)} vs. ${formatPointDate(previous.date)}`
      : 'Primer dato del período';
  const rateText = `1 ${from} = ${formatPairRate(selected.point.rate)} ${to}`;

  /** Mouse (al pasar) o dedo (al tocar o arrastrar): elige el punto más cercano en horizontal. */
  function selectFromPointer(event: PointerEvent<SVGSVGElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    if (box.width === 0) return;
    // De píxeles de pantalla a coordenadas del viewBox (el SVG se escala al ancho disponible).
    const svgX = ((event.clientX - box.left) / box.width) * WIDTH;
    let nearest = 0;
    coords.forEach((c, i) => {
      if (Math.abs(c.x - svgX) < Math.abs(coords[nearest].x - svgX)) nearest = i;
    });
    setActiveIndex(nearest);
  }

  /** Con el mouse, al salir del gráfico se vuelve al último dato. Con el dedo, queda el dato. */
  function handlePointerLeave(event: PointerEvent<SVGSVGElement>) {
    if (event.pointerType === 'mouse') setActiveIndex(null);
  }

  function handleKeyDown(event: KeyboardEvent<SVGSVGElement>) {
    let next: number;
    switch (event.key) {
      case 'ArrowLeft':
      case 'ArrowDown':
        next = current - 1;
        break;
      case 'ArrowRight':
      case 'ArrowUp':
        next = current + 1;
        break;
      case 'Home':
        next = 0;
        break;
      case 'End':
        next = lastIndex;
        break;
      default:
        return; // otras teclas (Tab, etc.) siguen con su comportamiento normal
    }
    event.preventDefault(); // que las flechas no muevan el scroll de la página
    setActiveIndex(Math.min(Math.max(next, 0), lastIndex));
  }

  return (
    <div className="flex flex-col gap-3">
      {/* Tres líneas siempre apiladas: así la caja no cambia de forma ni de alto al elegir un punto. */}
      <div
        data-testid="rate-readout"
        className="flex flex-col gap-1 rounded-lg bg-brand-50 px-4 py-3"
      >
        <p className="text-sm text-muted">
          {activeIndex === null ? 'Último dato' : 'Día seleccionado'} ·{' '}
          {formatPointDate(selected.point.date)}
        </p>
        <p className="text-lg font-semibold text-brand-700">{rateText}</p>
        <p
          className={`text-sm font-medium ${change === null ? 'text-muted' : variationColor(change)}`}
        >
          {changeText}
        </p>
      </div>

      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="h-auto w-full touch-pan-y rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500"
        role="slider"
        tabIndex={0}
        aria-label={`Evolución de 1 ${from} en ${to} del ${formatPointDate(points[0].date)} al ${formatPointDate(points[lastIndex].date)}. Con las flechas izquierda y derecha recorrés los días.`}
        aria-valuemin={0}
        aria-valuemax={lastIndex}
        aria-valuenow={current}
        aria-valuetext={`${formatPointDate(selected.point.date)}: ${rateText}. ${changeText}`}
        onMouseDown={(event) => event.preventDefault()}
        onPointerDown={selectFromPointer}
        onPointerMove={selectFromPointer}
        onPointerLeave={handlePointerLeave}
        onKeyDown={handleKeyDown}
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--color-brand-500)" stopOpacity="0.35" />
            <stop offset="100%" stopColor="var(--color-brand-500)" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Guías y etiquetas del eje Y: máxima arriba, mínima abajo */}
        {[...new Set([maxRate, minRate])].map((rate) => (
          <g key={rate}>
            <line
              x1={PAD.left}
              x2={WIDTH - PAD.right}
              y1={y(rate)}
              y2={y(rate)}
              className="stroke-line"
              strokeDasharray="4 4"
            />
            <text
              x={PAD.left - 8}
              y={y(rate) + 4}
              textAnchor="end"
              className="fill-muted text-[11px]"
            >
              {formatPairRate(rate)}
            </text>
          </g>
        ))}

        {area && <path d={area} fill={`url(#${gradientId})`} data-testid="rate-area" />}
        {coords.length > 1 && (
          <path
            d={line}
            fill="none"
            className="stroke-brand-600"
            strokeWidth={2.5}
            strokeLinejoin="round"
            strokeLinecap="round"
            data-testid="rate-line"
          />
        )}

        <circle
          cx={last.x}
          cy={last.y}
          r={4.5}
          className="fill-brand-600 stroke-card"
          strokeWidth={2}
        />

        {/* Marca del punto elegido: línea vertical y círculo */}
        {activeIndex !== null && (
          <g data-testid="rate-marker" pointerEvents="none">
            <line
              x1={selected.x}
              x2={selected.x}
              y1={PAD.top}
              y2={baseline}
              className="stroke-muted"
              strokeDasharray="3 3"
            />
            <circle
              cx={selected.x}
              cy={selected.y}
              r={5.5}
              className="fill-brand-600 stroke-card"
              strokeWidth={2.5}
            />
          </g>
        )}

        {/* Fechas del eje X: primera y última */}
        <text x={PAD.left} y={HEIGHT - 8} className="fill-muted text-[11px]">
          {formatPointDate(points[0].date)}
        </text>
        <text
          x={WIDTH - PAD.right}
          y={HEIGHT - 8}
          textAnchor="end"
          className="fill-muted text-[11px]"
        >
          {formatPointDate(points[lastIndex].date)}
        </text>
      </svg>
    </div>
  );
}
