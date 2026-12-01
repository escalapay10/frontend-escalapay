import { Link } from 'react-router-dom';

// Operaciones rápidas del dashboard: Comprar / Vender / Intercambiar, como tarjetas.
// Por ahora las tres llevan a /operations (la pantalla se arma en FE-4); cuando
// exista, cada una podrá abrirla con el tipo de operación ya elegido.

const ACTIONS = [
  {
    label: 'Comprar',
    description: 'Comprar moneda',
    symbol: '+',
    iconStyle: 'bg-emerald-100 text-emerald-700',
  },
  {
    label: 'Vender',
    description: 'Vender moneda',
    symbol: '−',
    iconStyle: 'bg-rose-100 text-rose-700',
  },
  {
    label: 'Intercambiar',
    description: 'Entre mis monedas',
    symbol: '⇄',
    iconStyle: 'bg-brand-100 text-brand-700',
  },
] as const;

export function QuickActions() {
  return (
    <nav aria-label="Operaciones rápidas" className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      {ACTIONS.map(({ label, description, symbol, iconStyle }) => (
        // aria-label deja el nombre accesible limpio ("Comprar") aunque la tarjeta tenga más texto
        <Link
          key={label}
          to="/operations"
          aria-label={label}
          className="flex flex-col items-center gap-2 rounded-xl border border-line bg-card p-5 text-center shadow-sm hover:border-brand-300 hover:bg-brand-50"
        >
          <span
            aria-hidden="true"
            className={`flex h-10 w-10 items-center justify-center rounded-full text-lg font-bold ${iconStyle}`}
          >
            {symbol}
          </span>
          <span className="text-sm font-semibold text-ink">{label}</span>
          <span className="text-xs text-muted">{description}</span>
        </Link>
      ))}
    </nav>
  );
}
