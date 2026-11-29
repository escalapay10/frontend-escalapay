import axios from 'axios';
import { env } from './env';

/** Clave del token en localStorage. FE-2 (AuthContext) reutiliza estas helpers. */
export const TOKEN_STORAGE_KEY = 'escalapay.token';

export function getToken(): string | null {
  return window.localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setToken(token: string): void {
  window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
}

export function clearToken(): void {
  window.localStorage.removeItem(TOKEN_STORAGE_KEY);
}

/**
 * Instancia axios compartida (FE-1).
 * - baseURL: VITE_API_URL del backend (Railway), incluyendo el prefijo /api.
 * - Request: adjunta `Authorization: Bearer <token>` si hay sesión.
 * - Response 401: limpia el token y cierra la sesión (ver setUnauthorizedHandler).
 */
export const apiClient = axios.create({
  baseURL: env.apiUrl,
  timeout: 15_000,
  headers: { 'Content-Type': 'application/json' },
});

type UnauthorizedHandler = () => void;
let unauthorizedHandler: UnauthorizedHandler | null = null;

/**
 * El AuthProvider se registra acá para que un 401 cierre la sesión DENTRO de React
 * (el guard redirige a /login sin recargar la página, conservando el estado de la SPA).
 * Sin handler registrado se usa la redirección clásica como respaldo.
 */
export function setUnauthorizedHandler(handler: UnauthorizedHandler | null): void {
  unauthorizedHandler = handler;
}

/**
 * En login y registro un 401/409 significa "datos incorrectos", no "sesión vencida":
 * no tienen que cerrar nada.
 */
const CREDENTIAL_ENDPOINTS = ['/auth/login', '/auth/register'];

apiClient.interceptors.request.use((config) => {
  const token = getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (axios.isAxiosError(error) && error.response?.status === 401) {
      const url = error.config?.url ?? '';
      const isCredentialRequest = CREDENTIAL_ENDPOINTS.some((endpoint) => url.endsWith(endpoint));

      if (!isCredentialRequest) {
        clearToken();
        if (unauthorizedHandler) {
          unauthorizedHandler();
        } else if (!window.location.pathname.startsWith('/login')) {
          window.location.assign('/login');
        }
      }
    }
    return Promise.reject(error);
  },
);
