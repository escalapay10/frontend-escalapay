import { useId } from 'react';
import type { Currency } from '../../../types';
import { formatRate } from '../../../lib/format';
import { formatPointDate } from '../rateFormat';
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

/** Se usa solo en el estado success del hook: `points` siempre trae al menos un punto. */
export function RateLineChart({ points, from, to }: RateLineChartProps) {
  const gradientId = `rate-area-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;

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

  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      className="h-auto w-full"
      role="img"
      aria-label={`Evolución de 1 ${from} en ${to} del ${formatPointDate(points[0].date)} al ${formatPointDate(points[points.length - 1].date)}`}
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
            {formatRate(rate)}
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

      {/* Un círculo invisible por punto: al pasar el mouse muestra fecha y tasa */}
      {coords.map(({ x: cx, y: cy, point }) => (
        <circle key={point.date} cx={cx} cy={cy} r={8} fill="transparent">
          <title>{`${formatPointDate(point.date)}: 1 ${from} = ${formatRate(point.rate)} ${to}`}</title>
        </circle>
      ))}
      <circle
        cx={last.x}
        cy={last.y}
        r={4.5}
        className="fill-brand-600 stroke-card"
        strokeWidth={2}
      />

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
        {formatPointDate(points[points.length - 1].date)}
      </text>
    </svg>
  );
}
