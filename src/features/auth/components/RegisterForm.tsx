import { useState } from 'react';
import type { FormEvent } from 'react';
import { Button } from '../../../components/ui/Button';
import { ErrorMessage } from '../../../components/ui/ErrorMessage';
import { Input } from '../../../components/ui/Input';
import { PasswordInput } from '../../../components/ui/PasswordInput';
import { focusFirstInvalid, useLiveValidation } from '../../../lib/useLiveValidation';
import { AuthError, AUTH_ERROR_MESSAGES } from '../authError';
import { useAuth } from '../useAuth';
import {
  instantConfirmationError,
  instantEmailError,
  instantNameError,
  PASSWORD_MIN_LENGTH,
  validateEmail,
  validateName,
  validateNewPassword,
  validatePasswordConfirmation,
} from '../validation';
import { Requirement } from './Requirement';

type Field = 'name' | 'email' | 'password' | 'confirmation';

/** ids fijos: para llevar el foco al primer campo con error al enviar */
const IDS: Record<Field, string> = {
  name: 'registro-nombre',
  email: 'registro-email',
  password: 'registro-contrasena',
  confirmation: 'registro-confirmacion',
};

/**
 * Registro con validación en vivo (pedido del mentor):
 * - lo que ya es seguro que está mal (un número en el nombre, un espacio en el email, una
 *   confirmación que dejó de coincidir) se avisa al instante, mientras se escribe;
 * - lo incompleto se avisa al salir del campo, para no marcar error en la primera letra;
 * - el error se va apenas se corrige, sin esperar a "Crear cuenta". "Este email ya está registrado"
 * se sigue avisando al enviar: solo lo sabe el backend.
 *
 * Tras registrarse el backend devuelve token + usuario, por lo que la sesión queda iniciada y
 * PublicOnlyRoute redirige al dashboard (donde aparece el saldo inicial ficticio del backend).
 */
export function RegisterForm() {
  const { register } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const live = useLiveValidation<Field>();

  // Las reglas son las de validation.ts; se recalculan en cada render (validación en vivo)
  const errors: Record<Field, string | undefined> = {
    name: validateName(name),
    email: validateEmail(email),
    password: validateNewPassword(password),
    confirmation: validatePasswordConfirmation(password, confirmation),
  };
  // Lo que ya es seguro que está mal se avisa al instante, aunque la persona siga escribiendo
  // (un número en el nombre). Lo incompleto ("car", "caro@gmai") espera a que salga del campo.
  const instantErrors: Record<Field, string | undefined> = {
    name: instantNameError(name),
    email: instantEmailError(email),
    password: undefined,
    confirmation: instantConfirmationError(password, confirmation),
  };
  // Si hay un error "al instante", se muestra siempre (también después de salir del campo), así el
  // mensaje no cambia de golpe al pasar al campo siguiente. Si no, se muestra el de siempre.
  const shown = (field: Field) =>
    instantErrors[field] ?? (live.isVisible(field) ? errors[field] : undefined);

  const longEnough = password.length >= PASSWORD_MIN_LENGTH && password.trim().length > 0;
  const passwordsMatch = confirmation.length > 0 && password === confirmation;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setServerError(null);
    live.markSubmitAttempted();

    if (Object.values(errors).some(Boolean)) {
      focusFirstInvalid([
        [IDS.name, errors.name],
        [IDS.email, errors.email],
        [IDS.password, errors.password],
        [IDS.confirmation, errors.confirmation],
      ]);
      return;
    }

    setSubmitting(true);
    try {
      await register({ name: name.trim(), email: email.trim(), password });
    } catch (error) {
      setServerError(error instanceof AuthError ? error.message : AUTH_ERROR_MESSAGES.UNKNOWN);
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <fieldset disabled={submitting} className="m-0 flex min-w-0 flex-col gap-4 border-0 p-0">
        {serverError && (
          <ErrorMessage title="No pudimos crear tu cuenta">{serverError}</ErrorMessage>
        )}

        <Input
          id={IDS.name}
          label="Nombre completo"
          autoComplete="name"
          value={name}
          error={shown('name')}
          onChange={(event) => setName(event.target.value)}
          onBlur={(event) => live.touch('name', event.target.value)}
        />
        <Input
          id={IDS.email}
          label="Correo electrónico"
          type="email"
          placeholder="nombre@correo.com"
          autoComplete="email"
          value={email}
          error={shown('email')}
          onChange={(event) => setEmail(event.target.value)}
          onBlur={(event) => live.touch('email', event.target.value)}
        />
        <PasswordInput
          id={IDS.password}
          label="Contraseña"
          autoComplete="new-password"
          value={password}
          error={shown('password')}
          liveHint
          hint={
            <Requirement met={longEnough}>Al menos {PASSWORD_MIN_LENGTH} caracteres</Requirement>
          }
          onChange={(event) => setPassword(event.target.value)}
          onBlur={(event) => live.touch('password', event.target.value)}
        />
        <PasswordInput
          id={IDS.confirmation}
          label="Confirmar contraseña"
          autoComplete="new-password"
          value={confirmation}
          error={shown('confirmation')}
          liveHint
          hint={
            passwordsMatch ? <Requirement met>Las contraseñas coinciden</Requirement> : undefined
          }
          onChange={(event) => setConfirmation(event.target.value)}
          onBlur={(event) => live.touch('confirmation', event.target.value)}
        />

        <Button type="submit" size="lg" loading={submitting} className="mt-2 w-full">
          Crear cuenta
        </Button>
      </fieldset>
    </form>
  );
}
