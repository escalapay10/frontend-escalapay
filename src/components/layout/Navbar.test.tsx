import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AuthContext } from '../../features/auth/auth-context';
import type { AuthContextValue } from '../../features/auth/auth-context';
import { Navbar } from './Navbar';

function renderNavbar(logout = vi.fn(), path = '/dashboard') {
  const value: AuthContextValue = {
    user: { id: '1', name: 'Ana', email: 'ana@escalapay.com' },
    isAuthenticated: true,
    isLoading: false,
    login: vi.fn(),
    register: vi.fn(),
    logout,
  };
  render(
    <MemoryRouter initialEntries={[path]}>
      <AuthContext.Provider value={value}>
        <Navbar />
      </AuthContext.Provider>
    </MemoryRouter>,
  );
  return { logout, user: userEvent.setup() };
}

describe('Navbar: cerrar sesión con confirmación', () => {
  it('al tocar "Cerrar sesión" pide confirmar y todavía NO cierra la sesión', async () => {
    const { logout, user } = renderNavbar();

    await user.click(screen.getByRole('button', { name: 'Cerrar sesión' }));

    expect(screen.getByRole('dialog', { name: '¿Cerrar sesión?' })).toBeInTheDocument();
    expect(logout).not.toHaveBeenCalled();
  });

  it('"Cancelar" cierra el diálogo y mantiene la sesión', async () => {
    const { logout, user } = renderNavbar();

    await user.click(screen.getByRole('button', { name: 'Cerrar sesión' }));
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(logout).not.toHaveBeenCalled();
  });

  it('Escape también cancela', async () => {
    const { logout, user } = renderNavbar();

    await user.click(screen.getByRole('button', { name: 'Cerrar sesión' }));
    await user.keyboard('{Escape}');

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(logout).not.toHaveBeenCalled();
  });

  it('confirmar cierra la sesión', async () => {
    const { logout, user } = renderNavbar();

    await user.click(screen.getByRole('button', { name: 'Cerrar sesión' }));
    const dialog = screen.getByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Cerrar sesión' }));

    expect(logout).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});

describe('Navbar: navegación en celular', () => {
  it('muestra las 4 secciones y marca la actual', () => {
    renderNavbar(vi.fn(), '/rates');
    const mobile = screen.getByRole('navigation', { name: 'Principal (móvil)' });
    const links = within(mobile).getAllByRole('link');
    expect(links.map((link) => link.textContent)).toEqual([
      'Dashboard',
      'Operaciones',
      'Movimientos',
      'Tasas',
    ]);
    expect(within(mobile).getByRole('link', { name: 'Tasas' })).toHaveAttribute(
      'aria-current',
      'page',
    );
  });

  it('las pestañas de celular quedan FUERA de la barra fija (se van al bajar)', () => {
    renderNavbar();
    const header = screen.getByRole('banner');
    const mobile = screen.getByRole('navigation', { name: 'Principal (móvil)' });
    expect(header).toHaveClass('sticky');
    expect(header).not.toContainElement(mobile);
    // Sigue justo después de la barra, así el orden con el teclado no cambia
    expect(header.nextElementSibling).toBe(mobile);
  });
});
