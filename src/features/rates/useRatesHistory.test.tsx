import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Currency } from '../../types';
import type { DateRange } from './dateRange';
import * as historyApi from './ratesHistory.api';
import { useRatesHistory } from './useRatesHistory';

vi.mock('./ratesHistory.api', async (importOriginal) => {
  const original = await importOriginal<typeof historyApi>();
  return { ...original, getRateHistory: vi.fn() };
});

const WEEK: DateRange = { startDate: '2026-12-01', endDate: '2026-12-07' };
const MONTH: DateRange = { startDate: '2026-11-08', endDate: '2026-12-07' };

const history: historyApi.RateHistory = {
  from: 'USD',
  to: 'EUR',
  ...WEEK,
  provider: 'frankfurter',
  points: [
    { date: '2026-12-01', rate: 0.91694 },
    { date: '2026-12-07', rate: 0.92307 },
  ],
  summary: {
    initialRate: 0.91694,
    finalRate: 0.92307,
    minRate: 0.91694,
    maxRate: 0.92423,
    variationPercentage: 0.67,
  },
};

type Props = { from: Currency; to: Currency; range: DateRange };
const render = (initialProps: Props) =>
  renderHook(({ from, to, range }: Props) => useRatesHistory(from, to, range), { initialProps });

describe('useRatesHistory', () => {
  beforeEach(() => {
    vi.mocked(historyApi.getRateHistory).mockReset();
    vi.mocked(historyApi.getRateHistory).mockResolvedValue(history);
  });

  it('arranca en loading, pide par y fechas, y pasa a success', async () => {
    const { result } = render({ from: 'USD', to: 'EUR', range: WEEK });
    expect(result.current.state).toEqual({ status: 'loading' });

    await waitFor(() => expect(result.current.state.status).toBe('success'));
    expect(vi.mocked(historyApi.getRateHistory).mock.calls[0].slice(0, 3)).toEqual([
      'USD',
      'EUR',
      WEEK,
    ]);
  });

  it('sin puntos (summary null) pasa a empty', async () => {
    vi.mocked(historyApi.getRateHistory).mockResolvedValue({
      ...history,
      points: [],
      summary: null,
    });
    const { result } = render({ from: 'USD', to: 'EUR', range: WEEK });
    await waitFor(() => expect(result.current.state).toEqual({ status: 'empty' }));
  });

  it('un error conocido muestra su mensaje en español', async () => {
    vi.mocked(historyApi.getRateHistory).mockRejectedValue(
      new historyApi.RateHistoryError('FX_HISTORY_UNAVAILABLE'),
    );
    const { result } = render({ from: 'USD', to: 'EUR', range: WEEK });
    await waitFor(() =>
      expect(result.current.state).toEqual({
        status: 'error',
        message: historyApi.RATE_HISTORY_ERROR_MESSAGES.FX_HISTORY_UNAVAILABLE,
      }),
    );
  });

  it('un error inesperado muestra el mensaje genérico, nunca el texto técnico', async () => {
    vi.mocked(historyApi.getRateHistory).mockRejectedValue(new Error('x is undefined'));
    const { result } = render({ from: 'USD', to: 'EUR', range: WEEK });
    await waitFor(() =>
      expect(result.current.state).toEqual({
        status: 'error',
        message: historyApi.RATE_HISTORY_ERROR_MESSAGES.UNKNOWN,
      }),
    );
  });

  it('al cambiar de período vuelve a loading (no muestra el gráfico viejo) y pide de nuevo', async () => {
    const { result, rerender } = render({ from: 'USD', to: 'EUR', range: WEEK });
    await waitFor(() => expect(result.current.state.status).toBe('success'));

    rerender({ from: 'USD', to: 'EUR', range: MONTH });
    expect(result.current.state).toEqual({ status: 'loading' });

    await waitFor(() => expect(result.current.state.status).toBe('success'));
    expect(vi.mocked(historyApi.getRateHistory).mock.calls[1][2]).toEqual(MONTH);
  });

  it('un objeto range nuevo con las mismas fechas no repite la petición', async () => {
    const { result, rerender } = render({ from: 'USD', to: 'EUR', range: WEEK });
    await waitFor(() => expect(result.current.state.status).toBe('success'));

    rerender({ from: 'USD', to: 'EUR', range: { ...WEEK } });
    expect(historyApi.getRateHistory).toHaveBeenCalledTimes(1);
  });

  it('reload vuelve a loading y se recupera del error', async () => {
    vi.mocked(historyApi.getRateHistory).mockRejectedValueOnce(
      new historyApi.RateHistoryError('NETWORK_ERROR'),
    );
    const { result } = render({ from: 'USD', to: 'EUR', range: WEEK });
    await waitFor(() => expect(result.current.state.status).toBe('error'));

    act(() => result.current.reload());
    expect(result.current.state).toEqual({ status: 'loading' });

    await waitFor(() => expect(result.current.state.status).toBe('success'));
    expect(historyApi.getRateHistory).toHaveBeenCalledTimes(2);
  });

  it('al desmontar cancela la petición en vuelo', () => {
    vi.mocked(historyApi.getRateHistory).mockReturnValue(new Promise(() => undefined));
    const { unmount } = render({ from: 'USD', to: 'EUR', range: WEEK });

    const signal = vi.mocked(historyApi.getRateHistory).mock.calls[0][3] as AbortSignal;
    expect(signal.aborted).toBe(false);
    unmount();
    expect(signal.aborted).toBe(true);
  });
});
