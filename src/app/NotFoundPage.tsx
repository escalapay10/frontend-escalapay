import { Link } from 'react-router-dom';
import { useAuth } from '../features/auth/useAuth';

/**
 * 404. El destino del botón depende de la sesión:
 * - con sesión → dashboard (su "inicio" dentro de la app)
 * - sin sesión → Home público (mandarlo al dashboard terminaba en el login, que confunde)
 */
export function NotFoundPage() {
  const { isAuthenticated } = useAuth();
  const target = isAuthenticated
    ? { to: '/dashboard', label: 'Volver al dashboard' }
    : { to: '/', label: 'Ir al inicio' };

  return (
    <section className="mx-auto max-w-md px-4 py-16 text-center">
      <p className="text-5xl font-semibold text-brand-600">404</p>
      <h1 className="mt-4 text-xl font-semibold text-ink">Página no encontrada</h1>
      <p className="mt-2 text-sm text-muted">La dirección que buscás no existe.</p>
      <Link
        to={target.to}
        className="mt-6 inline-flex min-h-11 items-center rounded-lg bg-brand-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2"
      >
        {target.label}
      </Link>
    </section>
  );
}
