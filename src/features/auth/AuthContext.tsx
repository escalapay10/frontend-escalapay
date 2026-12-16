import { useCallback, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { clearToken, getToken, setToken, setUnauthorizedHandler } from '../../lib/apiClient';
import type { AuthResponse, LoginRequest, RegisterRequest, User } from '../../types';
import { clearAllChatHistories } from '../chatbot/chatbot.storage';
import { getMe, login as loginRequest, register as registerRequest } from './auth.api';
import { AuthContext } from './auth-context';
import type { AuthContextValue } from './auth-context';
import { AuthError } from './authError';

export const USER_STORAGE_KEY = 'escalapay.user';

interface SessionState {
  user: User | null;
  /** true solo al cargar la página, mientras GET /auth/me valida el token guardado */
  validating: boolean;
}

function persistUser(user: User): void {
  try {
    window.localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
  } catch {
    // si no se puede persistir, la sesión dura mientras la pestaña esté abierta
  }
}

function clearSession(): void {
  clearToken();
  try {
    window.localStorage.removeItem(USER_STORAGE_KEY);
  } catch {
    // nada que hacer si el storage no está disponible
  }
  // La conversación con el asistente también es del usuario: no queda en el navegador al salir.
  clearAllChatHistories();
}

/**
 * Restaura la sesión al cargar la página. Hay sesión solo si existen AMBOS:
 * el token y el usuario. Si falta alguno (ej. el interceptor 401 borró el token),
 * se limpia todo para no quedar en un estado a medias.
 */
function readStoredSession(): User | null {
  try {
    const token = getToken();
    const rawUser = window.localStorage.getItem(USER_STORAGE_KEY);
    if (token && rawUser) return JSON.parse(rawUser) as User;
  } catch {
    // JSON corrupto o storage bloqueado: se trata como "sin sesión".
  }
  clearSession();
  return null;
}

/**
 * Inicialización perezosa y síncrona: con una sesión guardada, el primer render ya
 * conoce al usuario (no hay un frame "sin sesión" que expulse a /login al recargar),
 * y queda `validating` hasta que el backend confirme que el token sigue vigente.
 */
function initialSession(): SessionState {
  const user = readStoredSession();
  return { user, validating: user !== null };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<SessionState>(initialSession);

  // Validación de la sesión guardada contra GET /auth/me (una sola vez, al montar).
  useEffect(() => {
    if (!getToken()) return;

    const controller = new AbortController();
    getMe(controller.signal)
      .then((freshUser) => {
        persistUser(freshUser);
        setSession({ user: freshUser, validating: false });
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;

        if (error instanceof AuthError && error.code === 'INVALID_TOKEN') {
          // Token vencido (el JWT dura 1 día y no hay refresh): hay que iniciar sesión de nuevo.
          clearSession();
          setSession({ user: null, validating: false });
        } else {
          // Sin conexión o error del servidor: no podemos validar, pero conservamos la sesión.
          // No expone nada: el backend vuelve a verificar el token en cada request.
          setSession((previous) => ({ ...previous, validating: false }));
        }
      });

    return () => controller.abort();
  }, []);

  const startSession = useCallback((response: AuthResponse): AuthResponse => {
    setToken(response.token);
    persistUser(response.user);
    setSession({ user: response.user, validating: false });
    return response;
  }, []);

  const login = useCallback(
    async (payload: LoginRequest) => startSession(await loginRequest(payload)),
    [startSession],
  );

  const register = useCallback(
    async (payload: RegisterRequest) => startSession(await registerRequest(payload)),
    [startSession],
  );

  const logout = useCallback(() => {
    clearSession();
    setSession({ user: null, validating: false });
  }, []);

  // Un 401 en cualquier request cierra la sesión sin recargar la página.
  useEffect(() => {
    setUnauthorizedHandler(logout);
    return () => setUnauthorizedHandler(null);
  }, [logout]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user: session.user,
      isAuthenticated: session.user !== null,
      isLoading: session.validating,
      login,
      register,
      logout,
    }),
    [session, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
