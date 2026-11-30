import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { Spinner } from '../../components/ui/Spinner';
import { useAuth } from './useAuth';

interface FromState {
  from?: { pathname?: string };
}

/** Pantalla mínima mientras se valida la sesión guardada al cargar la página. */
function SessionLoading() {
  return (
    <div className="flex min-h-dvh items-center justify-center">
      <Spinner className="h-8 w-8 text-brand-600" label="Verificando sesión" />
    </div>
  );
}

/**
 * Guard de rutas privadas: sin sesión → /login, guardando a dónde quería ir
 * para volver ahí después de iniciar sesión. Mientras se valida la sesión
 * guardada NO redirige (evita expulsar a un usuario válido al recargar).
 */
export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) return <SessionLoading />;

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return <>{children}</>;
}

/**
 * Guard de rutas públicas (/login y /register): con sesión activa → no tiene
 * sentido mostrarlas, así que redirige a la página pendiente o al dashboard.
 * Es también lo que lleva al usuario al dashboard apenas inicia sesión.
 */
export function PublicOnlyRoute({ children }: { children: ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) return <SessionLoading />;

  if (isAuthenticated) {
    const from = (location.state as FromState | null)?.from?.pathname;
    return <Navigate to={from ?? '/dashboard'} replace />;
  }

  return <>{children}</>;
}
