import { AxiosError } from 'axios';
import type { AxiosResponse } from 'axios';
import { afterEach, describe, expect, it } from 'vitest';
import { apiClient } from '../../lib/apiClient';
import { getMe, toAuthError } from './auth.api';
import { AuthError } from './authError';
import { mockLogin, mockMe, mockRegister } from './mocks/auth.mock';

function axiosErrorWith(status: number, data?: unknown): AxiosError {
  return new AxiosError('fail', 'ERR_BAD_REQUEST', undefined, undefined, {
    status,
    data,
  } as AxiosResponse);
}

describe('toAuthError', () => {
  it('usa el code que envía el backend, sin depender de su mensaje', () => {
    const error = toAuthError(
      axiosErrorWith(409, { code: 'EMAIL_ALREADY_EXISTS', message: 'texto cualquiera' }),
    );
    expect(error.code).toBe('EMAIL_ALREADY_EXISTS');
    expect(error.message).toBe('Ya existe una cuenta con ese email.');
  });

  it('infiere el code desde el status cuando el backend no manda uno', () => {
    expect(toAuthError(axiosErrorWith(400)).code).toBe('VALIDATION_ERROR');
    expect(toAuthError(axiosErrorWith(401)).code).toBe('INVALID_CREDENTIALS');
    expect(toAuthError(axiosErrorWith(409)).code).toBe('EMAIL_ALREADY_EXISTS');
  });

  it('trata una respuesta 5xx o la falta de respuesta como servicio caído', () => {
    expect(toAuthError(axiosErrorWith(503)).code).toBe('NETWORK_ERROR');
    const noResponse = new AxiosError('Network Error', 'ERR_NETWORK');
    expect(toAuthError(noResponse).code).toBe('NETWORK_ERROR');
  });

  it('ignora codes desconocidos y cae a UNKNOWN con errores no-axios', () => {
    expect(toAuthError(new Error('boom')).code).toBe('UNKNOWN');
    expect(toAuthError(axiosErrorWith(418, { code: 'ALGO_RARO' })).code).toBe('UNKNOWN');
  });

  it('en /auth/me un 401 es INVALID_TOKEN (no "credenciales incorrectas")', () => {
    const error = toAuthError(axiosErrorWith(401), { unauthorizedCode: 'INVALID_TOKEN' });
    expect(error.code).toBe('INVALID_TOKEN');
    expect(error.message).toContain('sesión expiró');
  });

  it('deja pasar un AuthError ya normalizado', () => {
    const original = new AuthError('INVALID_TOKEN', 'x');
    expect(toAuthError(original)).toBe(original);
  });
});

describe('mock de auth', () => {
  it('login con credenciales correctas devuelve token y usuario sin contraseña', async () => {
    const response = await mockLogin({ email: 'DEMO@escalapay.com', password: 'Demo1234' });
    expect(response.token).toBeTruthy();
    expect(response.user.email).toBe('demo@escalapay.com');
    expect(response.user).not.toHaveProperty('password');
  });

  it('login con contraseña incorrecta falla con INVALID_CREDENTIALS', async () => {
    await expect(
      mockLogin({ email: 'demo@escalapay.com', password: 'incorrecta' }),
    ).rejects.toMatchObject({ code: 'INVALID_CREDENTIALS' });
  });

  it('registro de un email ya usado falla con EMAIL_ALREADY_EXISTS', async () => {
    await expect(
      mockRegister({ name: 'Otra', email: 'demo@escalapay.com', password: 'Otra12345' }),
    ).rejects.toMatchObject({ code: 'EMAIL_ALREADY_EXISTS' });
  });

  it('registro nuevo permite luego iniciar sesión', async () => {
    const created = await mockRegister({
      name: 'Nueva',
      email: 'nueva@escalapay.com',
      password: 'Nueva1234',
    });
    expect(created.user.name).toBe('Nueva');
    const logged = await mockLogin({ email: 'nueva@escalapay.com', password: 'Nueva1234' });
    expect(logged.user.id).toBe(created.user.id);
  });
});

describe('getMe', () => {
  const originalAdapter = apiClient.defaults.adapter;
  afterEach(() => {
    apiClient.defaults.adapter = originalAdapter;
  });

  function respondWith(data: unknown) {
    apiClient.defaults.adapter = (config) =>
      Promise.resolve({ status: 200, statusText: 'OK', data, headers: {}, config });
  }

  const user = { id: '1', name: 'Ana', email: 'ana@escalapay.com' };

  it('lee el usuario de la respuesta { user } del backend', async () => {
    respondWith({ user });
    await expect(getMe()).resolves.toEqual(user);
  });
});

describe('mockMe', () => {
  it('reconoce el token del usuario demo', async () => {
    const user = await mockMe('mock-token-mock-user-1');
    expect(user.email).toBe('demo@escalapay.com');
  });

  it('rechaza tokens desconocidos o ausentes con INVALID_TOKEN', async () => {
    await expect(mockMe('basura')).rejects.toMatchObject({ code: 'INVALID_TOKEN' });
    await expect(mockMe(null)).rejects.toMatchObject({ code: 'INVALID_TOKEN' });
  });
});
