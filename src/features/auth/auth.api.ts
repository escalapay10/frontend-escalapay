import axios from 'axios';
import { apiClient, getToken } from '../../lib/apiClient';
import { env } from '../../lib/env';
import type {
  ApiError,
  AuthErrorCode,
  AuthResponse,
  LoginRequest,
  RegisterRequest,
  User,
} from '../../types';
import { AUTH_ERROR_MESSAGES, AuthError } from './authError';
import { mockLogin, mockMe, mockRegister } from './mocks/auth.mock';

const KNOWN_CODES: ReadonlySet<string> = new Set<AuthErrorCode>([
  'VALIDATION_ERROR',
  'INVALID_CREDENTIALS',
  'EMAIL_ALREADY_EXISTS',
  'INVALID_TOKEN',
]);

/**
 * Traduce cualquier falla de axios a un AuthError.
 * Prioridad: 1) `code` que mande el backend, 2) status HTTP, 3) sin respuesta → red caída.
 */
export function toAuthError(
  error: unknown,
  options: { unauthorizedCode?: AuthErrorCode } = {},
): AuthError {
  if (error instanceof AuthError) return error;

  if (axios.isAxiosError<ApiError>(error)) {
    if (!error.response) {
      return new AuthError('NETWORK_ERROR', AUTH_ERROR_MESSAGES.NETWORK_ERROR);
    }

    const { status, data } = error.response;
    const code = data?.code;
    if (code && KNOWN_CODES.has(code)) {
      return new AuthError(code as AuthErrorCode, AUTH_ERROR_MESSAGES[code as AuthErrorCode]);
    }
    if (status === 400)
      return new AuthError('VALIDATION_ERROR', AUTH_ERROR_MESSAGES.VALIDATION_ERROR);
    if (status === 401) {
      // En login un 401 son credenciales incorrectas; en /auth/me, un token inválido o vencido.
      const code = options.unauthorizedCode ?? 'INVALID_CREDENTIALS';
      return new AuthError(code, AUTH_ERROR_MESSAGES[code]);
    }
    if (status === 409) {
      return new AuthError('EMAIL_ALREADY_EXISTS', AUTH_ERROR_MESSAGES.EMAIL_ALREADY_EXISTS);
    }
    if (status >= 500) return new AuthError('NETWORK_ERROR', AUTH_ERROR_MESSAGES.NETWORK_ERROR);
  }

  return new AuthError('UNKNOWN', AUTH_ERROR_MESSAGES.UNKNOWN);
}

export async function login(payload: LoginRequest): Promise<AuthResponse> {
  if (env.useMocks) return mockLogin(payload);
  try {
    const { data } = await apiClient.post<AuthResponse>('/auth/login', payload);
    return data;
  } catch (error) {
    throw toAuthError(error);
  }
}

export async function register(payload: RegisterRequest): Promise<AuthResponse> {
  if (env.useMocks) return mockRegister(payload);
  try {
    const { data } = await apiClient.post<AuthResponse>('/auth/register', payload);
    return data;
  } catch (error) {
    throw toAuthError(error);
  }
}

/**
 * Valida el token guardado contra el backend y devuelve el usuario actual.
 * Un 401 se traduce a INVALID_TOKEN (token vencido: el JWT dura 1 día y no hay refresh).
 */
export async function getMe(signal?: AbortSignal): Promise<User> {
  if (env.useMocks) return mockMe(getToken());
  try {
    const { data } = await apiClient.get<{ user: User }>('/auth/me', { signal });
    return data.user;
  } catch (error) {
    throw toAuthError(error, { unauthorizedCode: 'INVALID_TOKEN' });
  }
}
