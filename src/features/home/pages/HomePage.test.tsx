import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AuthContext } from '../../auth/auth-context';
import type { AuthContextValue } from '../../auth/auth-context';
import { PublicOnlyRoute } from '../../auth/ProtectedRoute';
import HomePage from './HomePage';

function renderHome(isAuthenticated = false) {
  const value: AuthContextValue = {
    user: isAuthenticated ? { id: '1', name: 'Ana', email: 'ana@escalapay.com' } : null,
    isAuthenticated,
    isLoading: false,
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
  };
  return render(
    <MemoryRouter initialEntries={['/']}>
      <AuthContext.Provider value={value}>
        <Routes>
          <Route
            path="/"
            element={
              <PublicOnlyRoute>
                <HomePage />
              </PublicOnlyRoute>
            }
          />
          <Route path="/dashboard" element={<p>Dashboard privado</p>} />
        </Routes>
      </AuthContext.Provider>
    </MemoryRouter>,
  );
}

describe('HomePage', () => {
  it('presenta la propuesta con un único h1 y aclara que las operaciones son simuladas', () => {
    renderHome();
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'Tu dinero, en cualquier escala.',
    );
    expect(screen.getByText('Proyecto académico · operaciones simuladas')).toBeInTheDocument();
    expect(screen.getByText(/No se usa dinero real/)).toBeInTheDocument();
  });

  it('lleva al registro y al login', () => {
    renderHome();
    const toRegister = screen
      .getAllByRole('link')
      .filter((link) => link.getAttribute('href') === '/register');
    const toLogin = screen
      .getAllByRole('link')
      .filter((link) => link.getAttribute('href') === '/login');
    expect(toRegister.length).toBeGreaterThan(0);
    expect(toLogin.length).toBeGreaterThan(0);
  });

  it('muestra misión, visión, valores y equipo', () => {
    renderHome();
    expect(screen.getByRole('heading', { name: 'Nuestra misión' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Nuestra visión' })).toBeInTheDocument();
    expect(screen.getByRole('list', { name: 'Nuestros valores' })).toHaveTextContent(
      'InnovaciónTransparenciaSeguridad',
    );
    expect(screen.getByText('Yeiny')).toBeInTheDocument();
  });

  it('con sesión activa, "/" redirige al dashboard', () => {
    renderHome(true);
    expect(screen.getByText('Dashboard privado')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument();
  });
});
