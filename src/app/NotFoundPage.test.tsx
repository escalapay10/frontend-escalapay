import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AuthContext } from '../features/auth/auth-context';
import type { AuthContextValue } from '../features/auth/auth-context';
import { NotFoundPage } from './NotFoundPage';

function renderNotFound(isAuthenticated: boolean) {
  const value: AuthContextValue = {
    user: isAuthenticated ? { id: '1', name: 'Ana', email: 'ana@escalapay.com' } : null,
    isAuthenticated,
    isLoading: false,
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
  };
  return render(
    <MemoryRouter initialEntries={['/noexiste']}>
      <AuthContext.Provider value={value}>
        <NotFoundPage />
      </AuthContext.Provider>
    </MemoryRouter>,
  );
}

describe('NotFoundPage', () => {
  it('sin sesión, ofrece ir al Home', () => {
    renderNotFound(false);
    expect(screen.getByRole('heading', { name: 'Página no encontrada' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ir al inicio' })).toHaveAttribute('href', '/');
    expect(screen.queryByRole('link', { name: 'Volver al dashboard' })).not.toBeInTheDocument();
  });

  it('con sesión, ofrece volver al dashboard', () => {
    renderNotFound(true);
    expect(screen.getByRole('link', { name: 'Volver al dashboard' })).toHaveAttribute(
      'href',
      '/dashboard',
    );
  });
});
