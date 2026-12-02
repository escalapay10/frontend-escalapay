import axios from 'axios';
import { apiClient } from '../../lib/apiClient';
import { env } from '../../lib/env';
import type { Currency, Rate } from '../../types';
import { mockRate } from './mocks/rate.mock';
import { RATE_ERROR_MESSAGES, RateError } from './rateError';

/** Traduce cualquier falla de axios a un RateError (la cancelación se deja pasar tal cual). */
export function toRateError(error: unknown): unknown {
  if (error instanceof RateError || axios.isCancel(error)) return error;

  if (axios.isAxiosError(error)) {
    const status = error.response?.status;
    const code = (error.response?.data as { code?: unknown } | undefined)?.code;

    // 503 FX_PROVIDERS_UNAVAILABLE: ni el proveedor principal ni el de respaldo respondieron.
    if (status === 503 && code === 'FX_PROVIDERS_UNAVAILABLE') {
      return new RateError(
        'FX_PROVIDERS_UNAVAILABLE',
        RATE_ERROR_MESSAGES.FX_PROVIDERS_UNAVAILABLE,
      );
    }
    // Sin respuesta (red caída) u otro error del servidor.
    if (!error.response || (status !== undefined && status >= 500)) {
      return new RateError('NETWORK_ERROR', RATE_ERROR_MESSAGES.NETWORK_ERROR);
    }
    // El 401 ya cierra la sesión desde el interceptor de apiClient.
    if (status === 401) {
      return new RateError('UNAUTHORIZED', RATE_ERROR_MESSAGES.UNAUTHORIZED);
    }
    if (status === 400) {
      return new RateError('VALIDATION_ERROR', RATE_ERROR_MESSAGES.VALIDATION_ERROR);
    }
  }
  return new RateError('UNKNOWN', RATE_ERROR_MESSAGES.UNKNOWN);
}

/**
 * GET /api/rates?from=USD&to=ARS (ruta protegida: el token va en Authorization).
 * Devuelve la tasa tal cual la manda el back; `respondedAt` es el momento en que
 * respondió el servidor (aunque el dato venga de su caché).
 */
export async function getRate(from: Currency, to: Currency, signal?: AbortSignal): Promise<Rate> {
  // En modo mock, respondedAt es "ahora" para que el texto se comporte como con el back real.
  if (env.useMocks) return { ...mockRate, from, to, respondedAt: new Date().toISOString() };
  try {
    const { data } = await apiClient.get<Rate>('/rates', { params: { from, to }, signal });
    return data;
  } catch (error) {
    throw toRateError(error);
  }
}
