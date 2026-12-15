import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient, setUnauthorizedHandler } from '../../lib/apiClient';
import { AuthProvider } from './AuthContext';
import * as authApi from './auth.api';
import { useAuth } from './useAuth';

vi.mock('./auth.api');

const ana = { id: '1', name: 'Ana', email: 'ana@escalapay.com' };

function Probe() {
  const { user, isAuthenticated, isLoading, login, logout } = useAuth();
  return (
    <div>
      <p>{isLoading ? 'Validando' : isAuthenticated ? `Hola ${user?.name}` : 'Sin sesión'}</p>
      <button onClick={() => void login({ email: 'ana@escalapay.com', password: 'x' })}>
        entrar
      </button>
      <button onClick={logout}>salir</button>
    </div>
  );
}

function renderProbe() {
  return render(
    <AuthProvider>
      <Probe />
    </AuthProvider>,
  );
}

describe('AuthProvider', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.resetAllMocks();
    vi.mocked(authApi.login).mockResolvedValue({ token: 'tok', user: ana });
    vi.mocked(authApi.getMe).mockResolvedValue(ana);
  });

  it('login guarda la sesión y logout la borra por completo', async () => {
    const user = userEvent.setup();
    renderProbe();
    expect(screen.getByText('Sin sesión')).toBeInTheDocument();

    await user.click(screen.getByText('entrar'));
    expect(await screen.findByText('Hola Ana')).toBeInTheDocument();
    expect(window.localStorage.getItem('escalapay.token')).toBe('tok');
    expect(window.localStorage.getItem('escalapay.user')).toContain('Ana');

    await user.click(screen.getByText('salir'));
    expect(screen.getByText('Sin sesión')).toBeInTheDocument();
    expect(window.localStorage.getItem('escalapay.token')).toBeNull();
    expect(window.localStorage.getItem('escalapay.user')).toBeNull();
  });

  it('logout también borra la conversación guardada del chat', async () => {
    const user = userEvent.setup();
    renderProbe();
    await user.click(screen.getByText('entrar'));
    await screen.findByText('Hola Ana');
    window.sessionStorage.setItem('escalapay.chat.1', '[]');

    await user.click(screen.getByText('salir'));

    expect(window.sessionStorage.getItem('escalapay.chat.1')).toBeNull();
  });

  it('al montar con sesión guardada la valida con el backend y actualiza el usuario', async () => {
    window.localStorage.setItem('escalapay.token', 'tok');
    window.localStorage.setItem(
      'escalapay.user',
      JSON.stringify({ id: '1', name: 'Nombre viejo', email: 'a@b.com' }),
    );
    renderProbe();

    expect(screen.getByText('Validando')).toBeInTheDocument();
    expect(await screen.findByText('Hola Ana')).toBeInTheDocument();
    expect(authApi.getMe).toHaveBeenCalledTimes(1);
    expect(window.localStorage.getItem('escalapay.user')).toContain('Ana');
  });

  it('un 401 en cualquier request cierra la sesión sin recargar la página', async () => {
    const user = userEvent.setup();
    renderProbe();
    await user.click(screen.getByText('entrar'));
    expect(await screen.findByText('Hola Ana')).toBeInTheDocument();

    // simula una respuesta 401 de un endpoint protegido (token vencido a mitad de sesión)
    apiClient.defaults.adapter = (config) =>
      Promise.reject(
        Object.assign(new Error('401'), {
          isAxiosError: true,
          config,
          response: { status: 401, data: {}, headers: {}, config },
        }),
      );
    await expect(apiClient.get('/wallet/balances')).rejects.toBeTruthy();

    expect(await screen.findByText('Sin sesión')).toBeInTheDocument();
    expect(window.localStorage.getItem('escalapay.token')).toBeNull();
    setUnauthorizedHandler(null);
  });
});
