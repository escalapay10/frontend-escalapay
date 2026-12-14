import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../features/auth/useAuth';
import { Logo } from '../brand/Logo';
import { Button } from '../ui/Button';
import { ConfirmDialog } from '../ui/ConfirmDialog';

const links = [
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/operations', label: 'Operaciones' },
  { to: '/transactions', label: 'Movimientos' },
  { to: '/rates', label: 'Tasas' },
];

/** Links sobre la barra violeta (desktop): blanco el activo, lavanda el resto (contraste 7.9:1). */
function desktopLinkClasses(isActive: boolean): string {
  return `inline-flex min-h-11 items-center border-b-2 px-3 text-sm transition-colors focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-white ${
    isActive
      ? 'border-white font-semibold text-white'
      : 'border-transparent text-brand-200 hover:text-white'
  }`;
}

/** Links de la franja blanca (celular): violeta y resaltado el activo. */
function mobileLinkClasses(isActive: boolean): string {
  return `inline-flex min-h-11 items-center justify-center rounded-md px-3 text-center text-sm transition-colors ${
    isActive ? 'bg-brand-50 font-semibold text-brand-700' : 'text-muted hover:text-ink'
  }`;
}

export function Navbar() {
  const { user, logout } = useAuth();
  const [confirmingLogout, setConfirmingLogout] = useState(false);

  return (
    <>
      {/* Solo la barra violeta queda fija al bajar: con letra grande, las pestañas de celular
          fijas ocupaban más de la mitad de la pantalla */}
      <header className="sticky top-0 z-30 border-line bg-brand-700 lg:border-b">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <NavLink
            to="/dashboard"
            className="min-w-8 rounded-md text-lg lg:shrink-0 focus-visible:outline-2 focus-visible:outline-white"
          >
            <Logo tone="light" className="max-w-full" />
          </NavLink>

          {/* Navegación principal (desktop) */}
          <nav aria-label="Principal" className="hidden gap-1 self-stretch lg:flex">
            {links.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                className={({ isActive }) => `${desktopLinkClasses(isActive)} h-full`}
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          {/* Menú de usuario: el nombre se oculta en pantallas chicas, el logout siempre se ve */}
          <div className="flex shrink-0 items-center gap-3 lg:shrink">
            {user && (
              <span className="hidden text-sm text-brand-100 lg:inline" title={user.email}>
                {user.name}
              </span>
            )}
            {/* En celular dice "Salir" para que entre junto al logo; el nombre accesible es siempre "Cerrar sesión" */}
            <Button
              variant="secondary"
              size="md"
              className="min-h-11 shrink-0"
              aria-label="Cerrar sesión"
              onClick={() => setConfirmingLogout(true)}
            >
              <span aria-hidden="true" className="sm:hidden">
                Salir
              </span>
              <span aria-hidden="true" className="hidden sm:inline">
                Cerrar sesión
              </span>
            </Button>
          </div>
        </div>
      </header>

      {/* Navegación móvil (FE-3): grilla que se acomoda, así las 4 secciones se ven siempre
          (con letra grande, una por fila) y la actual queda a la vista. No es fija: se va al bajar */}
      <nav
        aria-label="Principal (móvil)"
        className="grid grid-cols-[repeat(auto-fit,minmax(8.5rem,1fr))] gap-1 border-b border-line bg-card px-4 py-2 lg:hidden"
      >
        {links.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            className={({ isActive }) => mobileLinkClasses(isActive)}
          >
            {link.label}
          </NavLink>
        ))}
      </nav>

      <ConfirmDialog
        open={confirmingLogout}
        title="¿Cerrar sesión?"
        description="Vas a tener que iniciar sesión de nuevo para ver tus saldos."
        confirmLabel="Cerrar sesión"
        onConfirm={() => {
          setConfirmingLogout(false);
          logout();
        }}
        onCancel={() => setConfirmingLogout(false)}
      />
    </>
  );
}
