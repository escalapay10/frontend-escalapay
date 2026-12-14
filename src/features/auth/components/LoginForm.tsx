import { useState } from 'react';
import type { FormEvent } from 'react';
import { Button } from '../../../components/ui/Button';
import { ErrorMessage } from '../../../components/ui/ErrorMessage';
import { Input } from '../../../components/ui/Input';
import { PasswordInput } from '../../../components/ui/PasswordInput';
import { focusFirstInvalid, useLiveValidation } from '../../../lib/useLiveValidation';
import { AuthError, AUTH_ERROR_MESSAGES } from '../authError';
import { useAuth } from '../useAuth';
import { validateEmail, validateLoginPassword } from '../validation';

const IDS = { email: 'login-email', password: 'login-contrasena' } as const;

/**
 * Login con validación en vivo SOLO del formato del email (avisa al salir del campo).
 * La contraseña solo se pide al enviar y sin mostrar reglas: así no le damos pistas a quien
 * intenta adivinarla; si las credenciales son correctas lo decide el backend.
 *
 * Al iniciar sesión con éxito NO navega: el cambio de estado de AuthContext hace que
 * PublicOnlyRoute redirija solo (respetando la página que el usuario quería ver).
 */
export function LoginForm() {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const live = useLiveValidation<'email'>();

  const emailError = validateEmail(email);
  const passwordError = validateLoginPassword(password);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setServerError(null);
    live.markSubmitAttempted();

    if (emailError || passwordError) {
      focusFirstInvalid([
        [IDS.email, emailError],
        [IDS.password, passwordError],
      ]);
      return;
    }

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
          id={IDS.email}
          label="Correo electrónico"
          type="email"
          placeholder="nombre@correo.com"
          autoComplete="email"
          value={email}
          error={live.isVisible('email') ? emailError : undefined}
          onChange={(event) => setEmail(event.target.value)}
          onBlur={(event) => live.touch('email', event.target.value)}
        />
        <PasswordInput
          id={IDS.password}
          label="Contraseña"
          autoComplete="current-password"
          value={password}
          error={live.submitAttempted ? passwordError : undefined}
          onChange={(event) => setPassword(event.target.value)}
        />

        <Button type="submit" size="lg" loading={submitting} className="mt-2 w-full">
          Iniciar sesión
        </Button>
      </fieldset>
    </form>
  );
}
