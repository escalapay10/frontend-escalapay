import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../features/auth/useAuth';
import { Button } from '../ui/Button';
import { ConfirmDialog } from '../ui/ConfirmDialog';

const links = [
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/operations', label: 'Operaciones' },
  { to: '/transactions', label: 'Movimientos' },
  { to: '/rates', label: 'Tasas' },
];

function linkClasses(isActive: boolean): string {
  return `inline-flex min-h-11 items-center rounded-md px-3 text-sm transition-colors ${
    isActive ? 'font-medium text-brand-700' : 'text-muted hover:text-ink'
  }`;
}

export function Navbar() {
  const { user, logout } = useAuth();
  const [confirmingLogout, setConfirmingLogout] = useState(false);

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-card/90 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <NavLink
          to="/dashboard"
          className="flex items-center gap-2 text-base font-semibold text-brand-700"
        >
          <img src="/favicon.svg" alt="" className="h-7 w-7" aria-hidden="true" />
          Escala Pay
        </NavLink>

        {/* Navegación principal (desktop) */}
        <nav aria-label="Principal" className="hidden gap-1 md:flex">
          {links.map((link) => (
            <NavLink key={link.to} to={link.to} className={({ isActive }) => linkClasses(isActive)}>
              {link.label}
            </NavLink>
          ))}
        </nav>

        {/* Menú de usuario: el nombre se oculta en pantallas chicas, el logout siempre se ve */}
        <div className="flex items-center gap-3">
          {user && (
            <span className="hidden text-sm text-muted md:inline" title={user.email}>
              {user.name}
            </span>
          )}
          <Button
            variant="secondary"
            size="md"
            className="min-h-11"
            onClick={() => setConfirmingLogout(true)}
          >
            Cerrar sesión
          </Button>
        </div>
      </div>

      {/* Navegación móvil: scroll horizontal para que sea usable desde celular (FE-3) */}
      <nav
        aria-label="Principal (móvil)"
        className="flex gap-1 overflow-x-auto border-t border-line px-4 py-2 md:hidden"
      >
        {links.map((link) => (
          <NavLink key={link.to} to={link.to} className={({ isActive }) => linkClasses(isActive)}>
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
    </header>
  );
}
