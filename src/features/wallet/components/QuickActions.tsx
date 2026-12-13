import { Link } from 'react-router-dom';

// Operaciones rápidas del dashboard: las tres operaciones del alcance, en el mismo orden que las
// pestañas de Operaciones (Depositar · Comprar · Retirar). Cada tarjeta abre directo su pestaña
// (?tab=...). Los íconos son los mismos que usa Movimientos para cada tipo de operación.

const ACTIONS = [
  {
    label: 'Depositar',
    description: 'Sumar a tu saldo',
    tab: 'depositar',
    icon: 'M12 5v14m0 0-5-5m5 5 5-5', // flecha hacia abajo: entra plata
    iconStyle: 'bg-emerald-100 text-emerald-700',
  },
  {
    label: 'Comprar',
    description: 'Cambiar entre monedas',
    tab: 'comprar',
    icon: 'M7 7h11m0 0-3-3m3 3-3 3M17 17H6m0 0 3-3m-3 3 3 3', // dos flechas: conversión
    iconStyle: 'bg-brand-100 text-brand-700',
  },
  {
    label: 'Retirar',
    description: 'Sacar de tu saldo',
    tab: 'retirar',
    icon: 'M12 19V5m0 0-5 5m5-5 5 5', // flecha hacia arriba: sale plata
    iconStyle: 'bg-amber-100 text-amber-800',
  },
] as const;

export function QuickActions() {
  return (
    // En celular, una fila por operación (ícono a la izquierda). Desde sm, tarjetas en columnas
    // que se acomodan: con letra grande bajan de fila en vez de salirse de la pantalla.
    <nav
      aria-label="Operaciones rápidas"
      className="grid gap-3 sm:grid-cols-[repeat(auto-fit,minmax(9rem,1fr))] sm:gap-4"
    >
      {ACTIONS.map(({ label, description, tab, icon, iconStyle }) => (
        // aria-label deja el nombre accesible limpio ("Depositar") aunque la tarjeta tenga más texto
        <Link
          key={tab}
          to={`/operations?tab=${tab}`}
          aria-label={label}
          className="flex min-h-11 min-w-0 items-center gap-3 rounded-xl border border-line bg-card p-4 shadow-sm hover:border-brand-300 hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 sm:flex-col sm:gap-2 sm:p-5 sm:text-center"
        >
          <span
            aria-hidden="true"
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${iconStyle}`}
          >
            <svg
              viewBox="0 0 24 24"
              className="h-5 w-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d={icon} />
            </svg>
          </span>
          <span className="min-w-0">
            <span className="block text-sm font-semibold text-ink">{label}</span>
            <span className="block text-xs text-muted">{description}</span>
          </span>
        </Link>
      ))}
    </nav>
  );
}
