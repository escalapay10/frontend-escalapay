import type { ReactNode } from 'react';
import { AuthProvider } from '../features/auth/AuthContext';

/**
 * Proveedores globales de la aplicación.
 * Futuros providers (si hicieran falta) se agregan acá, no en main.tsx.
 */
export function AppProviders({ children }: { children: ReactNode }) {
  return <AuthProvider>{children}</AuthProvider>;
}
