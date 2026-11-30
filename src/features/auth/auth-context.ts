import { createContext } from 'react';
import type { AuthResponse, LoginRequest, RegisterRequest, User } from '../../types';

export interface AuthContextValue {
  /** Usuario con sesión activa, o null si no hay sesión. */
  user: User | null;
  isAuthenticated: boolean;
  /**
   * true mientras se valida con el backend la sesión guardada (solo al cargar la página).
   * Los guards esperan a que sea false antes de decidir si redirigen a /login.
   */
  isLoading: boolean;
  login: (payload: LoginRequest) => Promise<AuthResponse>;
  register: (payload: RegisterRequest) => Promise<AuthResponse>;
  logout: () => void;
}

/**
 * Vive en su propio archivo (y no en AuthContext.tsx) porque la regla de lint
 * react-refresh/only-export-components exige que un archivo de componentes
 * exporte únicamente componentes.
 */
export const AuthContext = createContext<AuthContextValue | null>(null);
