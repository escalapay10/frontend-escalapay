import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../AuthContext';
import { AuthError } from '../authError';
import * as authApi from '../auth.api';
import { RegisterForm } from './RegisterForm';

vi.mock('../auth.api');

const SESSION = {
  token: 'tok',
  user: { id: '1', name: 'Ana Pérez', email: 'ana@escalapay.com', createdAt: '2026-12-05' },
};

function renderForm() {
  return render(
    <MemoryRouter>
      <AuthProvider>
        <RegisterForm />
      </AuthProvider>
    </MemoryRouter>,
  );
}

type User = ReturnType<typeof userEvent.setup>;

/** Completa el formulario; cada campo es opcional para poder armar casos inválidos. */
async function fillForm(
  user: User,
  values: { name?: string; email?: string; password?: string; confirmation?: string },
) {
  if (values.name) await user.type(screen.getByLabelText('Nombre completo'), values.name);
  if (values.email) await user.type(screen.getByLabelText('Correo electrónico'), values.email);
  if (values.password) await user.type(screen.getByLabelText('Contraseña'), values.password);
  if (values.confirmation) {
    await user.type(screen.getByLabelText('Confirmar contraseña'), values.confirmation);
  }
}

function submit(user: User) {
  return user.click(screen.getByRole('button', { name: 'Crear cuenta' }));
}

describe('RegisterForm', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.resetAllMocks();
  });

  it('con todo vacío muestra un error por campo y NO llama al backend', async () => {
    const user = userEvent.setup();
    renderForm();

    await submit(user);

    expect(screen.getByText('Ingresá tu nombre.')).toBeInTheDocument();
    expect(screen.getByText('Ingresá tu email.')).toBeInTheDocument();
    expect(screen.getByText('Ingresá una contraseña.')).toBeInTheDocument();
    expect(screen.getByText('Repetí tu contraseña.')).toBeInTheDocument();
    expect(authApi.register).not.toHaveBeenCalled();
  });

  it('rechaza un email escrito en el campo Nombre', async () => {
    const user = userEvent.setup();
    renderForm();

    await fillForm(user, {
      name: 'pedro@gmail.com',
      email: 'pedro@gmail.com',
      password: 'Demo1234',
      confirmation: 'Demo1234',
    });
    await submit(user);

    expect(screen.getByText(/El nombre solo puede tener letras/)).toBeInTheDocument();
    expect(authApi.register).not.toHaveBeenCalled();
  });

  it('rechaza una contraseña formada solo por espacios', async () => {
    const user = userEvent.setup();
    renderForm();

    await fillForm(user, {
      name: 'Pedro',
      email: 'pedro@gmail.com',
      password: '        ',
      confirmation: '        ',
    });
    await submit(user);

    expect(
      screen.getByText('La contraseña no puede estar formada solo por espacios.'),
    ).toBeInTheDocument();
    expect(authApi.register).not.toHaveBeenCalled();
  });

  it('avisa si las contraseñas no coinciden y no llama al backend', async () => {
    const user = userEvent.setup();
    renderForm();

    await fillForm(user, {
      name: 'Pedro',
      email: 'pedro@gmail.com',
      password: 'Demo1234',
      confirmation: 'Demo12345',
    });
    await submit(user);

    expect(screen.getByText('Las contraseñas no coinciden.')).toBeInTheDocument();
    expect(authApi.register).not.toHaveBeenCalled();
  });

  it('envía nombre y email sin espacios sobrantes y guarda la sesión', async () => {
    const user = userEvent.setup();
    vi.mocked(authApi.register).mockResolvedValue(SESSION);
    renderForm();

    await fillForm(user, {
      name: '  Ana Pérez ',
      email: '  ana@escalapay.com ',
      password: 'Demo1234',
      confirmation: 'Demo1234',
    });
    await submit(user);

    expect(authApi.register).toHaveBeenCalledWith({
      name: 'Ana Pérez',
      email: 'ana@escalapay.com',
      password: 'Demo1234',
    });
    expect(window.localStorage.getItem('escalapay.token')).toBe('tok');
  });

  it('NO recorta la contraseña: se envía exactamente lo que escribió la persona', async () => {
    const user = userEvent.setup();
    vi.mocked(authApi.register).mockResolvedValue(SESSION);
    renderForm();

    await fillForm(user, {
      name: 'Ana',
      email: 'ana@escalapay.com',
      password: ' mi clave 123 ',
      confirmation: ' mi clave 123 ',
    });
    await submit(user);

    expect(authApi.register).toHaveBeenCalledWith({
      name: 'Ana',
      email: 'ana@escalapay.com',
      password: ' mi clave 123 ',
    });
  });

  it('mientras el registro está en curso deshabilita campos y botón (evita doble envío)', async () => {
    const user = userEvent.setup();
    let finish!: () => void;
    vi.mocked(authApi.register).mockReturnValue(
      new Promise((resolve) => {
        finish = () => resolve(SESSION);
      }),
    );
    renderForm();

    await fillForm(user, {
      name: 'Ana',
      email: 'ana@escalapay.com',
      password: 'Demo1234',
      confirmation: 'Demo1234',
    });
    await submit(user);

    expect(screen.getByLabelText('Nombre completo')).toBeDisabled();
    expect(screen.getByLabelText('Correo electrónico')).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Crear cuenta' })).toBeDisabled();
    expect(authApi.register).toHaveBeenCalledTimes(1);

    await act(async () => finish());
  });

  it('si el email ya existe muestra el mensaje del backend y deja reintentar', async () => {
    const user = userEvent.setup();
    vi.mocked(authApi.register).mockRejectedValue(
      new AuthError('EMAIL_ALREADY_EXISTS', 'Ya existe una cuenta con ese email.'),
    );
    renderForm();

    await fillForm(user, {
      name: 'Ana',
      email: 'ana@escalapay.com',
      password: 'Demo1234',
      confirmation: 'Demo1234',
    });
    await submit(user);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Ya existe una cuenta con ese email.',
    );
    expect(screen.getByRole('button', { name: 'Crear cuenta' })).toBeEnabled();
    expect(window.localStorage.getItem('escalapay.token')).toBeNull();
  });

  it('ante un error inesperado muestra un mensaje genérico en vez de romperse', async () => {
    const user = userEvent.setup();
    vi.mocked(authApi.register).mockRejectedValue(new Error('boom'));
    renderForm();

    await fillForm(user, {
      name: 'Ana',
      email: 'ana@escalapay.com',
      password: 'Demo1234',
      confirmation: 'Demo1234',
    });
    await submit(user);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Ocurrió un error inesperado. Intentá nuevamente.',
    );
  });
});
