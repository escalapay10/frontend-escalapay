import type { AuthResponse, LoginRequest, RegisterRequest, User } from '../../../types';
import { AuthError } from '../authError';

/**
 * Backend simulado de autenticación (solo se usa con VITE_USE_MOCKS=true).
 *
 * - Vive en memoria: al recargar la página se pierden los usuarios registrados
 *   (a propósito: así nunca guardamos contraseñas en el navegador, ni siquiera de prueba).
 * - Replica el contrato BORRADOR: mismos códigos de error que el backend real.
 */

const LATENCY_MS = 400;

interface MockUser extends User {
  password: string;
}

const users: MockUser[] = [
  {
    id: 'mock-user-1',
    name: 'Usuario Demo',
    email: 'demo@escalapay.com',
    password: 'Demo1234',
    createdAt: '2026-11-25T12:00:00.000Z',
  },
];

function wait(ms = LATENCY_MS): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

const TOKEN_PREFIX = 'mock-token-';

function toPublicUser(user: MockUser): User {
  return { id: user.id, name: user.name, email: user.email, createdAt: user.createdAt };
}

function toResponse(user: MockUser): AuthResponse {
  return { token: `${TOKEN_PREFIX}${user.id}`, user: toPublicUser(user) };
}

export async function mockLogin({ email, password }: LoginRequest): Promise<AuthResponse> {
  await wait();
  const user = users.find((u) => u.email === email.toLowerCase());
  if (!user || user.password !== password) {
    throw new AuthError('INVALID_CREDENTIALS', 'Email o contraseña incorrectos.');
  }
  return toResponse(user);
}

export async function mockRegister({
  name,
  email,
  password,
}: RegisterRequest): Promise<AuthResponse> {
  await wait();
  const normalizedEmail = email.toLowerCase();
  if (users.some((u) => u.email === normalizedEmail)) {
    throw new AuthError('EMAIL_ALREADY_EXISTS', 'Ya existe una cuenta con ese email.');
  }
  const user: MockUser = {
    id: `mock-user-${users.length + 1}`,
    name,
    email: normalizedEmail,
    password,
    createdAt: new Date().toISOString(),
  };
  users.push(user);
  return toResponse(user);
}

/**
 * Equivale a GET /auth/me. Como los usuarios viven en memoria, un usuario registrado
 * con el mock deja de existir al recargar (su sesión se considera inválida);
 * el usuario demo siempre existe.
 */
export async function mockMe(token: string | null): Promise<User> {
  await wait();
  const user =
    token && token.startsWith(TOKEN_PREFIX)
      ? users.find((u) => `${TOKEN_PREFIX}${u.id}` === token)
      : undefined;
  if (!user) {
    throw new AuthError('INVALID_TOKEN', 'Tu sesión expiró. Iniciá sesión nuevamente.');
  }
  return toPublicUser(user);
}
