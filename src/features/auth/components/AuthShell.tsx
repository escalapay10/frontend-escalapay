import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Logo } from '../../../components/brand/Logo';

interface AuthShellProps {
  title: string;
  subtitle: string;
  children: ReactNode;
  /** Pie del formulario: link para alternar entre login y registro */
  footer: ReactNode;
}

const FEATURES = [
  { icon: '$', text: 'USD · EUR · ARS en una sola cuenta' },
  { icon: '%', text: 'Ves la comisión antes de confirmar' },
  { icon: '✉', text: 'Email de confirmación por cada operación' },
];

/**
 * Marco compartido por login y registro (mobile-first):
 * - Celular: franja violeta con el logo y el formulario a todo el ancho debajo.
 * - Desktop (lg, 1024 px): dos columnas, panel de marca a la izquierda y formulario a la derecha.
 * El panel de marca repite el mensaje del Home para que la persona sepa dónde está.
 */
export function AuthShell({ title, subtitle, children, footer }: AuthShellProps) {
  return (
    <div className="flex min-h-dvh flex-col lg:grid lg:grid-cols-2">
      <aside className="relative overflow-hidden bg-linear-to-br from-brand-900 via-brand-700 to-brand-600 px-5 py-5 text-white lg:flex lg:flex-col lg:justify-between lg:px-14 lg:py-12">
        <Link
          to="/"
          className="inline-flex rounded-md text-lg focus-visible:outline-2 focus-visible:outline-white lg:text-xl"
        >
          <Logo tone="light" />
        </Link>

        <div className="hidden lg:block">
          <p className="max-w-md text-4xl leading-tight font-bold tracking-tight">
            Tu billetera multimoneda para viajar.
          </p>
          <p className="mt-4 max-w-md text-lg text-brand-100">
            Dólares, euros y pesos en un solo lugar, con tasas transparentes en cada cambio.
          </p>
          <ul className="mt-8 space-y-3">
            {FEATURES.map((feature) => (
              <li key={feature.text} className="flex items-center gap-3 text-brand-50">
                <span
                  aria-hidden="true"
                  className="grid h-8 w-8 place-items-center rounded-lg bg-white/15 text-sm"
                >
                  {feature.icon}
                </span>
                {feature.text}
              </li>
            ))}
          </ul>
        </div>

        <Link
          to="/"
          className="hidden self-start rounded-md text-sm text-brand-200 hover:text-white focus-visible:outline-2 focus-visible:outline-white lg:inline-flex"
        >
          ← Volver al inicio
        </Link>

        {/* Escalones decorativos de fondo (mismo dibujo del logo) */}
        <svg
          viewBox="0 0 40 40"
          aria-hidden="true"
          className="pointer-events-none absolute -right-8 -bottom-4 hidden h-72 w-72 opacity-15 lg:block"
        >
          <path d="M9 30h7v-6h6v-6h6v-6h4v18H9z" fill="#fff" />
        </svg>
      </aside>

      <main className="flex flex-1 items-start justify-center px-5 py-8 sm:items-center sm:py-12">
        <div className="w-full max-w-md">
          <h1 className="text-3xl font-bold tracking-tight text-brand-900">{title}</h1>
          <p className="mt-2 mb-6 text-muted">{subtitle}</p>
          {children}
          <p className="mt-6 text-center text-sm text-muted">{footer}</p>
          <p className="mt-4 text-center lg:hidden">
            <Link to="/" className="text-sm text-muted hover:text-ink">
              ← Volver al inicio
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
