import { useEffect, useState } from 'react';
import type { Rate } from '../../../types';
import { formatRate } from '../../../lib/format';
import { AGO_REFRESH_MS, agoText } from '../rateTime';

// Tarjeta que muestra la tasa de cambio del dashboard: par de monedas,
// proveedor y "consultado hace X min" calculado a partir de respondedAt (momento
// en que respondió el back, no la fecha del proveedor).
// Las props usan el tipo compartido `Rate` (types/index.ts): si el contrato
// cambia, TypeScript avisa acá también en vez de pasar en silencio.
// Colores: usa los tokens del equipo (styles/index.css), no grises genéricos.

export function RateCard({ from, to, rate, provider, respondedAt }: Rate) {
  // React solo vuelve a dibujar cuando cambia un estado o una prop: que pase el
  // tiempo no cuenta. Guardamos "ahora" en un estado y lo actualizamos cada minuto,
  // así el texto sube solo mientras la pantalla está abierta.
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), AGO_REFRESH_MS);
    return () => clearInterval(id); // al salir de la pantalla se frena el reloj
  }, []);

  return (
    <div className="rounded-xl border border-line bg-card p-6 shadow-sm">
      <p className="text-sm font-medium text-muted">Tasa de cambio</p>
      <p className="mt-2 text-3xl font-semibold text-ink">
        1 {from} = {formatRate(rate)} {to}
      </p>
      <p className="mt-3 text-xs text-muted">
        {provider} · {agoText(respondedAt, now)}
      </p>
    </div>
  );
}
