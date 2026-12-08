import { useState } from 'react';
import type { FormEvent } from 'react';
import { Button } from '../../../components/ui/Button';
import { ErrorMessage } from '../../../components/ui/ErrorMessage';
import { Input } from '../../../components/ui/Input';
import { PasswordInput } from '../../../components/ui/PasswordInput';
import { AuthError, AUTH_ERROR_MESSAGES } from '../authError';
import { useAuth } from '../useAuth';
import { validateEmail, validateLoginPassword } from '../validation';

interface FieldErrors {
  email?: string;
  password?: string;
}

/**
 * Al iniciar sesión con éxito NO navega: el cambio de estado de AuthContext hace
 * que PublicOnlyRoute redirija solo (respetando la página que el usuario quería ver).
 */
export function LoginForm() {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setServerError(null);

    const errors: FieldErrors = {
      email: validateEmail(email),
      password: validateLoginPassword(password),
    };
    setFieldErrors(errors);
    if (errors.email || errors.password) return;

    setSubmitting(true);
    try {
      await login({ email: email.trim(), password });
    } catch (error) {
      setServerError(error instanceof AuthError ? error.message : AUTH_ERROR_MESSAGES.UNKNOWN);
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <fieldset disabled={submitting} className="m-0 flex min-w-0 flex-col gap-4 border-0 p-0">
        {serverError && (
          <ErrorMessage title="No pudimos iniciar sesión">{serverError}</ErrorMessage>
        )}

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
          autoComplete="current-password"
          value={password}
          error={fieldErrors.password}
          onChange={(event) => setPassword(event.target.value)}
        />

        <Button type="submit" size="lg" loading={submitting} className="mt-2 w-full">
          Iniciar sesión
        </Button>
      </fieldset>
    </form>
  );
}
