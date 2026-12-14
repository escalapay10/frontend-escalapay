import axios from 'axios';
import { apiClient } from '../../lib/apiClient';
import { env } from '../../lib/env';
import type { Currency } from '../../types';
import type { DateRange } from './dateRange';

/* ---------- Tipos: contrato GET /api/rates/history (PDF del back, 07/12) ---------- */

/** Un punto del gráfico: una fecha y su tasa (1 `from` = `rate` `to`). */
export interface RatePoint {
  date: string; // YYYY-MM-DD
  rate: number; // con todos los decimales del proveedor
}

/** Indicadores del período, calculados por el back. El front solo les da formato. */
export interface RateHistorySummary {
  initialRate: number;
  finalRate: number;
  minRate: number;
  maxRate: number;
  variationPercentage: number; // 0.67 = +0,67 %
}

export interface RateHistory {
  from: Currency;
  to: Currency;
  startDate: string;
  endDate: string;
  provider: string;
  points: RatePoint[]; // ordenados por fecha ascendente; puede venir vacío
  summary: RateHistorySummary | null; // null cuando no hay datos
}

/* ---------- Errores ya traducidos al español (la UI solo mira code y message) ---------- */

export type RateHistoryErrorCode =
  'FX_HISTORY_UNAVAILABLE' | 'VALIDATION_ERROR' | 'UNAUTHORIZED' | 'NETWORK_ERROR' | 'UNKNOWN';

export const RATE_HISTORY_ERROR_MESSAGES: Record<RateHistoryErrorCode, string> = {
  FX_HISTORY_UNAVAILABLE:
    'No pudimos obtener el historial de tasas en este momento. Intentá nuevamente en unos minutos.',
  VALIDATION_ERROR: 'Revisá las monedas y el período elegido (hasta un año atrás).',
  UNAUTHORIZED: 'Tu sesión expiró. Iniciá sesión nuevamente.',
  NETWORK_ERROR: 'No pudimos cargar el historial de tasas. Intentá nuevamente en unos minutos.',
  UNKNOWN: 'Ocurrió un error inesperado al cargar el historial de tasas.',
};

export class RateHistoryError extends Error {
  readonly code: RateHistoryErrorCode;

  constructor(code: RateHistoryErrorCode) {
    super(RATE_HISTORY_ERROR_MESSAGES[code]);
    this.name = 'RateHistoryError';
    this.code = code;
  }
}

/** Traduce cualquier falla de axios a un RateHistoryError (la cancelación pasa tal cual). */
export function toRateHistoryError(error: unknown): unknown {
  if (error instanceof RateHistoryError || axios.isCancel(error)) return error;

  if (axios.isAxiosError(error)) {
    const status = error.response?.status;
    const code = (error.response?.data as { code?: unknown } | undefined)?.code;

    if (status === 503 && code === 'FX_HISTORY_UNAVAILABLE') {
      return new RateHistoryError('FX_HISTORY_UNAVAILABLE');
    }
    if (!error.response || (status !== undefined && status >= 500)) {
      return new RateHistoryError('NETWORK_ERROR');
    }
    // El 401 ya cierra la sesión desde el interceptor de apiClient.
    if (status === 401) return new RateHistoryError('UNAUTHORIZED');
    if (status === 400) return new RateHistoryError('VALIDATION_ERROR');
  }
  return new RateHistoryError('UNKNOWN');
}

/* ---------- Mock (solo con VITE_USE_MOCKS=true) ---------- */

const MOCK_POINTS: RatePoint[] = [
  { date: '2026-12-01', rate: 0.91694 },
  { date: '2026-12-02', rate: 0.92011 },
  { date: '2026-12-03', rate: 0.92423 },
  { date: '2026-12-04', rate: 0.92105 },
  { date: '2026-12-05', rate: 0.92105 },
  { date: '2026-12-06', rate: 0.92105 },
  { date: '2026-12-07', rate: 0.92307 },
];

function mockRateHistory(from: Currency, to: Currency, range: DateRange): RateHistory {
  return {
    from,
    to,
    ...range,
    provider: 'frankfurter',
    points: MOCK_POINTS,
    summary: {
      initialRate: 0.91694,
      finalRate: 0.92307,
      minRate: 0.91694,
      maxRate: 0.92423,
      variationPercentage: 0.67,
    },
  };
}

/* ---------- Llamada ---------- */

/**
 * GET /api/rates/history?from&to&startDate&endDate (ruta protegida).
 * Devuelve la respuesta tal cual: el gráfico usa `points` y las tarjetas `summary`.
 */
export async function getRateHistory(
  from: Currency,
  to: Currency,
  range: DateRange,
  signal?: AbortSignal,
): Promise<RateHistory> {
  if (env.useMocks) return mockRateHistory(from, to, range);
  try {
    const { data } = await apiClient.get<RateHistory>('/rates/history', {
      params: { from, to, startDate: range.startDate, endDate: range.endDate },
      signal,
    });
    return data;
  } catch (error) {
    throw toRateHistoryError(error);
  }
}
