import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Rate } from '../../types';
import { RATE_ERROR_MESSAGES, RateError } from './rateError';
import * as ratesApi from './rates.api';
import { useRate } from './useRate';

vi.mock('./rates.api');

const rate: Rate = {
  from: 'USD',
  to: 'ARS',
  rate: 1050.25,
  provider: 'frankfurter',
  respondedAt: '2026-11-30T21:00:00.000Z',
};

describe('useRate', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(ratesApi.getRate).mockResolvedValue(rate);
  });

  it('arranca en loading, pide el par indicado y pasa a success con la tasa', async () => {
    const { result } = renderHook(() => useRate('USD', 'ARS'));
    expect(result.current.state).toEqual({ status: 'loading' });

    await waitFor(() => expect(result.current.state.status).toBe('success'));
    expect(result.current.state).toEqual({ status: 'success', data: rate });
    expect(vi.mocked(ratesApi.getRate).mock.calls[0].slice(0, 2)).toEqual(['USD', 'ARS']);
  });

  it('si ningún proveedor responde muestra el mensaje de proveedores caídos', async () => {
    vi.mocked(ratesApi.getRate).mockRejectedValue(
      new RateError('FX_PROVIDERS_UNAVAILABLE', RATE_ERROR_MESSAGES.FX_PROVIDERS_UNAVAILABLE),
    );
    const { result } = renderHook(() => useRate());

    await waitFor(() => expect(result.current.state.status).toBe('error'));
    expect(result.current.state).toEqual({
      status: 'error',
      message: RATE_ERROR_MESSAGES.FX_PROVIDERS_UNAVAILABLE,
    });
  });

  it('un error inesperado muestra el mensaje genérico, nunca el texto técnico', async () => {
    vi.mocked(ratesApi.getRate).mockRejectedValue(new Error('TypeError: x is undefined'));
    const { result } = renderHook(() => useRate());

    await waitFor(() => expect(result.current.state.status).toBe('error'));
    expect(result.current.state).toEqual({ status: 'error', message: RATE_ERROR_MESSAGES.UNKNOWN });
  });

  it('reload vuelve a loading y se recupera del error', async () => {
    vi.mocked(ratesApi.getRate).mockRejectedValueOnce(
      new RateError('NETWORK_ERROR', RATE_ERROR_MESSAGES.NETWORK_ERROR),
    );
    const { result } = renderHook(() => useRate());
    await waitFor(() => expect(result.current.state.status).toBe('error'));

    act(() => result.current.reload());
    expect(result.current.state).toEqual({ status: 'loading' });

    await waitFor(() => expect(result.current.state.status).toBe('success'));
    expect(ratesApi.getRate).toHaveBeenCalledTimes(2);
  });

  it('al desmontar cancela la petición en vuelo', () => {
    vi.mocked(ratesApi.getRate).mockReturnValue(new Promise(() => undefined));
    const { unmount } = renderHook(() => useRate());

    const signal = vi.mocked(ratesApi.getRate).mock.calls[0][2] as AbortSignal;
    expect(signal.aborted).toBe(false);
    unmount();
    expect(signal.aborted).toBe(true);
  });
});
