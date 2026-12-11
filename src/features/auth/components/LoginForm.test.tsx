import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../AuthContext';
import { AuthError } from '../authError';
import * as authApi from '../auth.api';
import { LoginForm } from './LoginForm';

vi.mock('../auth.api');

function renderForm() {
  return render(
    <MemoryRouter>
      <AuthProvider>
        <LoginForm />
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe('LoginForm', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.resetAllMocks();
  });

  it('muestra errores de validación y NO llama al backend si hay campos inválidos', async () => {
    const user = userEvent.setup();
    renderForm();

    await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }));

    expect(screen.getByText('Ingresá tu email.')).toBeInTheDocument();
    expect(screen.getByText('Ingresá tu contraseña.')).toBeInTheDocument();
    expect(authApi.login).not.toHaveBeenCalled();
  });

  it('envía el email sin espacios y guarda la sesión cuando el login es exitoso', async () => {
    const user = userEvent.setup();
    vi.mocked(authApi.login).mockResolvedValue({
      token: 'tok',
      user: { id: '1', name: 'Ana', email: 'ana@escalapay.com', createdAt: '2026-11-25' },
    });
    renderForm();

    await user.type(screen.getByLabelText('Correo electrónico'), '  ana@escalapay.com ');
    await user.type(screen.getByLabelText('Contraseña'), 'Demo1234');
    await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }));

    expect(authApi.login).toHaveBeenCalledWith({
      email: 'ana@escalapay.com',
      password: 'Demo1234',
    });
    expect(window.localStorage.getItem('escalapay.token')).toBe('tok');
  });

  it('mientras el login está en curso deshabilita campos y botón (evita doble envío)', async () => {
    const user = userEvent.setup();
    let finish!: () => void;
    vi.mocked(authApi.login).mockReturnValue(
      new Promise((resolve) => {
        finish = () =>
          resolve({
            token: 'tok',
            user: { id: '1', name: 'Ana', email: 'ana@escalapay.com' },
          });
      }),
    );
    renderForm();

    await user.type(screen.getByLabelText('Correo electrónico'), 'ana@escalapay.com');
    await user.type(screen.getByLabelText('Contraseña'), 'Demo1234');
    await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }));

    expect(screen.getByLabelText('Correo electrónico')).toBeDisabled();
    expect(screen.getByLabelText('Contraseña')).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Iniciar sesión' })).toBeDisabled();
    expect(authApi.login).toHaveBeenCalledTimes(1);

    await act(async () => finish());
  });

  it('muestra el error del backend (credenciales inválidas) y deja reintentar', async () => {
    const user = userEvent.setup();
    vi.mocked(authApi.login).mockRejectedValue(
      new AuthError('INVALID_CREDENTIALS', 'Email o contraseña incorrectos.'),
    );
    renderForm();

    await user.type(screen.getByLabelText('Correo electrónico'), 'ana@escalapay.com');
    await user.type(screen.getByLabelText('Contraseña'), 'mala');
    await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Email o contraseña incorrectos.');
    expect(screen.getByRole('button', { name: 'Iniciar sesión' })).toBeEnabled();
    expect(window.localStorage.getItem('escalapay.token')).toBeNull();
  });
});

describe('LoginForm · validación en vivo', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.resetAllMocks();
  });

  it('marca el formato del email al salir del campo y lo borra apenas se corrige', async () => {
    const user = userEvent.setup();
    renderForm();
    const email = screen.getByLabelText('Correo electrónico');
    await user.type(email, 'ana@');
    expect(screen.queryByText('Ingresá un email válido.')).not.toBeInTheDocument();

    await user.tab();
    expect(screen.getByText('Ingresá un email válido.')).toBeInTheDocument();

    await user.type(email, 'escalapay.com');
    expect(screen.queryByText('Ingresá un email válido.')).not.toBeInTheDocument();
  });

  it('no muestra reglas de contraseña: solo pide que no esté vacía, y al enviar', async () => {
    const user = userEvent.setup();
    renderForm();
    const password = screen.getByLabelText('Contraseña');
    await user.type(password, '1');
    await user.tab();
    expect(screen.queryByText(/caracteres/)).not.toBeInTheDocument();
    expect(password).not.toHaveAttribute('aria-invalid', 'true');
  });

  it('al enviar con errores lleva el foco al primer campo inválido', async () => {
    const user = userEvent.setup();
    renderForm();
    await user.type(screen.getByLabelText('Correo electrónico'), 'ana@escalapay.com');
    await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }));

    expect(screen.getByLabelText('Contraseña')).toHaveFocus();
    expect(screen.getByText('Ingresá tu contraseña.')).toBeInTheDocument();
    expect(authApi.login).not.toHaveBeenCalled();
  });
});
