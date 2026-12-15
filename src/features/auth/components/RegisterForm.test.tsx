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

/**
 * Lo que el lector de pantalla anuncia como descripción del campo: el texto del elemento
 * al que apunta aria-describedby, sin los íconos decorativos (aria-hidden).
 */
function describedText(field: HTMLElement) {
  const id = field.getAttribute('aria-describedby');
  const description = id ? document.getElementById(id)?.cloneNode(true) : null;
  if (!(description instanceof HTMLElement)) return '';
  description.querySelectorAll('[aria-hidden="true"]').forEach((icon) => icon.remove());
  return description.textContent?.trim() ?? '';
}

describe('RegisterForm · validación en vivo', () => {
  beforeEach(() => {
    vi.mocked(authApi.register).mockReset();
  });

  it('no marca el email mientras se escribe; lo marca al salir del campo', async () => {
    const user = userEvent.setup();
    renderForm();
    await user.type(screen.getByLabelText('Correo electrónico'), 'ana@');
    expect(screen.queryByText('Ingresá un email válido.')).not.toBeInTheDocument();

    await user.tab();
    expect(screen.getByText('Ingresá un email válido.')).toBeInTheDocument();
    expect(screen.getByLabelText('Correo electrónico')).toHaveAttribute('aria-invalid', 'true');
  });

  it('una vez visible, el error se va apenas el valor queda bien (sin volver a enviar)', async () => {
    const user = userEvent.setup();
    renderForm();
    const email = screen.getByLabelText('Correo electrónico');
    await user.type(email, 'ana@');
    await user.tab();
    expect(screen.getByText('Ingresá un email válido.')).toBeInTheDocument();

    await user.type(email, 'escalapay.com');
    expect(screen.queryByText('Ingresá un email válido.')).not.toBeInTheDocument();
  });

  it('pasar por un campo vacío con Tab no lo marca como obligatorio', async () => {
    const user = userEvent.setup();
    renderForm();
    await user.click(screen.getByLabelText('Nombre completo'));
    await user.tab();
    expect(screen.queryByText('Ingresá tu nombre.')).not.toBeInTheDocument();
  });

  it('la ayuda de la contraseña está siempre visible y se tilda al llegar a 8 caracteres', async () => {
    const user = userEvent.setup();
    renderForm();
    const password = screen.getByLabelText('Contraseña');
    expect(describedText(password)).toBe('Requisito: Al menos 8 caracteres');

    await user.type(password, '1234567');
    expect(describedText(password)).toBe('Requisito: Al menos 8 caracteres');

    await user.type(password, '8');
    expect(describedText(password)).toBe('Cumplido: Al menos 8 caracteres');
  });

  it('avisa "Las contraseñas coinciden" solo cuando coinciden', async () => {
    const user = userEvent.setup();
    renderForm();
    await user.type(screen.getByLabelText('Contraseña'), 'Secreta123');
    const confirmation = screen.getByLabelText('Confirmar contraseña');

    await user.type(confirmation, 'Secreta12');
    expect(screen.queryByText('Las contraseñas coinciden')).not.toBeInTheDocument();

    await user.type(confirmation, '3');
    expect(describedText(confirmation)).toBe('Cumplido: Las contraseñas coinciden');
  });

  it('al enviar con errores lleva el foco al primer campo inválido y no llama al backend', async () => {
    const user = userEvent.setup();
    renderForm();
    await fillForm(user, { name: 'Ana Pérez', email: 'ana@', password: 'Secreta123' });
    await submit(user);

    expect(screen.getByLabelText('Correo electrónico')).toHaveFocus();
    expect(screen.getByText('Ingresá un email válido.')).toBeInTheDocument();
    expect(screen.getByText('Repetí tu contraseña.')).toBeInTheDocument();
    expect(authApi.register).not.toHaveBeenCalled();
  });

  it('las ayudas de contraseña se anuncian al cambiar (aria-live), incluso "coinciden" que aparece después', async () => {
    const user = userEvent.setup();
    renderForm();
    const passwordHint = document.getElementById('registro-contrasena-hint');
    const confirmationHint = document.getElementById('registro-confirmacion-hint');
    expect(passwordHint).toHaveAttribute('aria-live', 'polite');
    expect(confirmationHint).toHaveAttribute('aria-live', 'polite');
    expect(confirmationHint).toBeEmptyDOMElement();

    await user.type(screen.getByLabelText('Contraseña'), 'Secreta123');
    await user.type(screen.getByLabelText('Confirmar contraseña'), 'Secreta123');
    expect(document.getElementById('registro-confirmacion-hint')).toBe(confirmationHint);
    expect(confirmationHint).toHaveTextContent('Las contraseñas coinciden');
  });

  describe('errores al instante (sin salir del campo ni enviar)', () => {
    it('un número en el nombre se avisa mientras se escribe y se va al corregirlo', async () => {
      const user = userEvent.setup();
      renderForm();
      const name = screen.getByLabelText('Nombre completo');

      await user.type(name, 'Caro3');
      expect(name).toHaveFocus();
      expect(screen.getByText(/El nombre solo puede tener letras/)).toBeInTheDocument();
      expect(name).toHaveAttribute('aria-invalid', 'true');

      await user.type(name, '{Backspace}');
      expect(screen.queryByText(/El nombre solo puede tener letras/)).not.toBeInTheDocument();
    });

    it('un nombre incompleto no se marca mientras se escribe, sí al salir del campo', async () => {
      const user = userEvent.setup();
      renderForm();

      await user.type(screen.getByLabelText('Nombre completo'), 'C');
      expect(screen.queryByText(/al menos 2 caracteres/)).not.toBeInTheDocument();

      await user.tab();
      expect(screen.getByText('El nombre debe tener al menos 2 caracteres.')).toBeInTheDocument();
    });

    it('un espacio en el email se avisa al instante; un email incompleto, al salir', async () => {
      const user = userEvent.setup();
      renderForm();
      const email = screen.getByLabelText('Correo electrónico');

      await user.type(email, 'caro gmail');
      expect(screen.getByText('El email no puede tener espacios.')).toBeInTheDocument();

      await user.clear(email);
      await user.type(email, 'caro@gmai');
      expect(screen.queryByText(/email/i, { selector: 'p' })).not.toBeInTheDocument();

      await user.tab();
      expect(screen.getByText('Ingresá un email válido.')).toBeInTheDocument();
    });

    it('la confirmación avisa apenas deja de coincidir, no mientras coincide', async () => {
      const user = userEvent.setup();
      renderForm();
      await user.type(screen.getByLabelText('Contraseña'), 'Clave123');
      const confirmation = screen.getByLabelText('Confirmar contraseña');

      await user.type(confirmation, 'Cla');
      expect(screen.queryByText('Las contraseñas no coinciden.')).not.toBeInTheDocument();

      await user.type(confirmation, 'x');
      expect(screen.getByText('Las contraseñas no coinciden.')).toBeInTheDocument();
    });
  });
});
