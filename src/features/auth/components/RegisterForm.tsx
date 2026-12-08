import { useState } from 'react';
import type { FormEvent } from 'react';
import { Button } from '../../../components/ui/Button';
import { ErrorMessage } from '../../../components/ui/ErrorMessage';
import { Input } from '../../../components/ui/Input';
import { PasswordInput } from '../../../components/ui/PasswordInput';
import { AuthError, AUTH_ERROR_MESSAGES } from '../authError';
import { useAuth } from '../useAuth';
import {
  PASSWORD_MIN_LENGTH,
  validateEmail,
  validateName,
  validateNewPassword,
  validatePasswordConfirmation,
} from '../validation';

interface FieldErrors {
  name?: string;
  email?: string;
  password?: string;
  confirmation?: string;
}

/**
 * Tras registrarse el backend devuelve token + usuario, por lo que la sesión
 * queda iniciada y PublicOnlyRoute redirige al dashboard (donde aparecerá
 * el saldo inicial ficticio que registra el backend).
 */
export function RegisterForm() {
  const { register } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setServerError(null);

    const errors: FieldErrors = {
      name: validateName(name),
      email: validateEmail(email),
      password: validateNewPassword(password),
      confirmation: validatePasswordConfirmation(password, confirmation),
    };
    setFieldErrors(errors);
    if (Object.values(errors).some(Boolean)) return;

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
          label="Nombre completo"
          autoComplete="name"
          value={name}
          error={fieldErrors.name}
          onChange={(event) => setName(event.target.value)}
        />
        <Input
          label="Correo electrónico"
          type="email"
          placeholder="nombre@correo.com"
          autoComplete="email"
          value={email}
          error={fieldErrors.email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <PasswordInput
          label="Contraseña"
          autoComplete="new-password"
          hint={`Mínimo ${PASSWORD_MIN_LENGTH} caracteres.`}
          value={password}
          error={fieldErrors.password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <PasswordInput
          label="Confirmar contraseña"
          autoComplete="new-password"
          value={confirmation}
          error={fieldErrors.confirmation}
          onChange={(event) => setConfirmation(event.target.value)}
        />

        <Button type="submit" size="lg" loading={submitting} className="mt-2 w-full">
          Crear cuenta
        </Button>
      </fieldset>
    </form>
  );
}
