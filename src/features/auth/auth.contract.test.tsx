import { render, screen } from '@testing-library/react';
import type { AxiosAdapter } from 'axios';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { apiClient, setUnauthorizedHandler } from '../../lib/apiClient';
import { AuthProvider } from './AuthContext';
import { getMe, login, register } from './auth.api';
import { useAuth } from './useAuth';

/**
 * TESTS DE CONTRATO con el backend.
 * Las respuestas son las que el equipo de backend confirmó (ejemplos reales de
 * POST /api/auth/register, POST /api/auth/login y GET /api/auth/me).
 * Si el backend cambia su formato, estos tests fallan y avisan ANTES de que se rompa una pantalla.
 */

const originalAdapter = apiClient.defaults.adapter;
const user = { id: 'uuid', name: 'Mariana López', email: 'mariana@ejemplo.com' };

/** Simula al backend respondiendo con ese status y cuerpo. */
function backendResponds(status: number, data: unknown) {
  const adapter: AxiosAdapter = (config) => {
    const response = { status, statusText: '', data, headers: {}, config };
    if (status >= 400) {
      return Promise.reject(
        Object.assign(new Error(String(status)), { isAxiosError: true, config, response }),
      );
    }
    return Promise.resolve(response);
  };
  apiClient.defaults.adapter = adapter;
}

describe('contrato de autenticación con el backend', () => {
  beforeEach(() => {
    window.localStorage.clear();
    // evita la redirección de respaldo (window.location) cuando no hay AuthProvider montado
    setUnauthorizedHandler(() => undefined);
  });
  afterEach(() => {
    apiClient.defaults.adapter = originalAdapter;
    setUnauthorizedHandler(null);
  });

  it('POST /auth/register → 201 { message, user, token }', async () => {
    backendResponds(201, { message: 'Usuario registrado exitosamente', user, token: 'JWT' });
    const response = await register({
      name: 'Mariana López',
      email: 'mariana@ejemplo.com',
      password: '12345678',
    });
    expect(response.token).toBe('JWT');
    expect(response.user).toEqual(user);
  });

  it('POST /auth/login → 200 { message, user, token }', async () => {
    backendResponds(200, { message: 'Inicio de sesión exitoso', user, token: 'JWT' });
    const response = await login({ email: 'mariana@ejemplo.com', password: 'x' });
    expect(response.token).toBe('JWT');
    expect(response.user).toEqual(user);
  });

  it('GET /auth/me → 200 { user }', async () => {
    backendResponds(200, { user });
    await expect(getMe()).resolves.toEqual(user);
  });

  it('login con 401 sin `code` (email inexistente o contraseña mala, mismo resultado)', async () => {
    backendResponds(401, { message: 'Credenciales inválidas' });
    await expect(login({ email: 'a@b.com', password: 'x' })).rejects.toMatchObject({
      code: 'INVALID_CREDENTIALS',
    });
  });

  it('registro con 409 sin `code` → EMAIL_ALREADY_EXISTS', async () => {
    backendResponds(409, { message: 'El email ya está registrado' });
    await expect(
      register({ name: 'Ana', email: 'a@b.com', password: '12345678' }),
    ).rejects.toMatchObject({ code: 'EMAIL_ALREADY_EXISTS' });
  });

  it('validación con 400 y `errors` sin `code` → VALIDATION_ERROR', async () => {
    backendResponds(400, {
      message: 'Datos inválidos',
      errors: [{ field: 'password', message: 'mínimo 8 caracteres' }],
    });
    await expect(register({ name: 'Ana', email: 'a@b.com', password: '1' })).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
    });
  });

  it('GET /auth/me con 401 → INVALID_TOKEN', async () => {
    backendResponds(401, { message: 'Token inválido o expirado' });
    await expect(getMe()).rejects.toMatchObject({ code: 'INVALID_TOKEN' });
  });

  it('un error 500 se informa como servicio no disponible', async () => {
    backendResponds(500, { message: 'Error interno' });
    await expect(login({ email: 'a@b.com', password: 'x' })).rejects.toMatchObject({
      code: 'NETWORK_ERROR',
    });
  });

  it('AuthProvider restaura la sesión validándola con la respuesta real de /auth/me', async () => {
    window.localStorage.setItem('escalapay.token', 'JWT');
    window.localStorage.setItem(
      'escalapay.user',
      JSON.stringify({ id: 'uuid', name: 'Nombre viejo', email: 'v@v.com' }),
    );
    backendResponds(200, { user });

    function Probe() {
      const { user: current, isLoading } = useAuth();
      return <p>{isLoading ? 'Validando' : current?.name}</p>;
    }
    render(
      <AuthProvider>
        <Probe />
      </AuthProvider>,
    );

    expect(await screen.findByText('Mariana López')).toBeInTheDocument();
  });
});
