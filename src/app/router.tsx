import { createBrowserRouter } from 'react-router-dom';
import { AppLayout } from '../components/layout/AppLayout';
import { ProtectedRoute, PublicOnlyRoute } from '../features/auth/ProtectedRoute';
import HomePage from '../features/home/pages/HomePage';
import LoginPage from '../features/auth/pages/LoginPage';
import RegisterPage from '../features/auth/pages/RegisterPage';
import DashboardPage from '../features/wallet/pages/DashboardPage';
import OperationsPage from '../features/operations/pages/OperationsPage';
import TransactionsPage from '../features/transactions/pages/TransactionsPage';
import RatesPage from '../features/rates/pages/RatesPage';
import { NotFoundPage } from './NotFoundPage';

/**
 * Router COMPLETO desde el Sprint 1 (decisión de Fase 0):
 * todas las rutas existen desde el inicio; las que aún no están construidas
 * renderizan un placeholder. Así evitamos renombrar rutas a mitad del Sprint 2.
 *
 * - / → Home público; con sesión activa redirige al dashboard (PublicOnlyRoute)
 * - /login y /register → públicas (FE-2: Caro); con sesión activa redirigen al dashboard
 * - resto → protegidas por ProtectedRoute, dentro del AppLayout (layout sin path propio)
 */
export const router = createBrowserRouter([
  {
    path: '/',
    element: (
      <PublicOnlyRoute>
        <HomePage />
      </PublicOnlyRoute>
    ),
  },
  {
    element: <AppLayout />,
    children: [
      {
        path: 'dashboard',
        element: (
          <ProtectedRoute>
            <DashboardPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'operations',
        element: (
          <ProtectedRoute>
            <OperationsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'transactions',
        element: (
          <ProtectedRoute>
            <TransactionsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'rates',
        element: (
          <ProtectedRoute>
            <RatesPage />
          </ProtectedRoute>
        ),
      },
    ],
  },
  {
    path: '/login',
    element: (
      <PublicOnlyRoute>
        <LoginPage />
      </PublicOnlyRoute>
    ),
  },
  {
    path: '/register',
    element: (
      <PublicOnlyRoute>
        <RegisterPage />
      </PublicOnlyRoute>
    ),
  },
  { path: '*', element: <NotFoundPage /> },
]);
