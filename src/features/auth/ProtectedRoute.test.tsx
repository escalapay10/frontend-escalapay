import { act, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { setToken } from '../../lib/apiClient';
import type { User } from '../../types';
import { AuthProvider, USER_STORAGE_KEY } from './AuthContext';
import * as authApi from './auth.api';
import { AuthError } from './authError';
import { ProtectedRoute, PublicOnlyRoute } from './ProtectedRoute';

vi.mock('./auth.api');

const ana: User = { id: '1', name: 'Ana', email: 'ana@escalapay.com' };

function seedSession() {
  setToken('tok');
  window.localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(ana));
}

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <Routes>
          <Route
            path="/login"
            element={
              <PublicOnlyRoute>
                <p>Pantalla de login</p>
              </PublicOnlyRoute>
            }
          />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <p>Contenido privado</p>
              </ProtectedRoute>
            }
          />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe('guards de rutas', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.resetAllMocks();
    vi.mocked(authApi.getMe).mockResolvedValue(ana);
  });

  it('sin sesión, una ruta privada redirige a /login sin consultar al backend', () => {
    renderAt('/dashboard');
    expect(screen.getByText('Pantalla de login')).toBeInTheDocument();
    expect(screen.queryByText('Contenido privado')).not.toBeInTheDocument();
    expect(authApi.getMe).not.toHaveBeenCalled();
  });

  it('con sesión válida, una ruta privada muestra su contenido', async () => {
    seedSession();
    renderAt('/dashboard');
    expect(await screen.findByText('Contenido privado')).toBeInTheDocument();
    expect(authApi.getMe).toHaveBeenCalledTimes(1);
  });

  it('con sesión, /login redirige al dashboard', async () => {
    seedSession();
    renderAt('/login');
    expect(await screen.findByText('Contenido privado')).toBeInTheDocument();
    expect(screen.queryByText('Pantalla de login')).not.toBeInTheDocument();
  });

  it('mientras valida la sesión muestra un spinner y NO redirige a /login', async () => {
    seedSession();
    let resolveMe!: (user: User) => void;
    vi.mocked(authApi.getMe).mockReturnValue(
      new Promise<User>((resolve) => {
        resolveMe = resolve;
      }),
    );
    renderAt('/dashboard');

    expect(screen.getByRole('status', { name: 'Verificando sesión' })).toBeInTheDocument();
    expect(screen.queryByText('Pantalla de login')).not.toBeInTheDocument();
    expect(screen.queryByText('Contenido privado')).not.toBeInTheDocument();

    await act(async () => resolveMe(ana));
    expect(screen.getByText('Contenido privado')).toBeInTheDocument();
  });

  it('si el backend dice que el token venció, limpia la sesión y manda a /login', async () => {
    seedSession();
    vi.mocked(authApi.getMe).mockRejectedValue(new AuthError('INVALID_TOKEN', 'vencido'));
    renderAt('/dashboard');

    expect(await screen.findByText('Pantalla de login')).toBeInTheDocument();
    expect(window.localStorage.getItem('escalapay.token')).toBeNull();
    expect(window.localStorage.getItem(USER_STORAGE_KEY)).toBeNull();
  });

  it('si no hay conexión para validar, conserva la sesión en lugar de expulsar al usuario', async () => {
    seedSession();
    vi.mocked(authApi.getMe).mockRejectedValue(new AuthError('NETWORK_ERROR', 'sin conexión'));
    renderAt('/dashboard');

    expect(await screen.findByText('Contenido privado')).toBeInTheDocument();
    expect(window.localStorage.getItem('escalapay.token')).toBe('tok');
  });

  it('con token pero sin usuario guardado, la sesión se considera inválida', () => {
    setToken('tok');
    renderAt('/dashboard');
    expect(screen.getByText('Pantalla de login')).toBeInTheDocument();
    expect(window.localStorage.getItem('escalapay.token')).toBeNull();
    expect(authApi.getMe).not.toHaveBeenCalled();
  });
});
