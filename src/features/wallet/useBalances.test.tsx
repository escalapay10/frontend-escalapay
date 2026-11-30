import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { WalletBalancesResponse } from '../../types';
import { useBalances } from './useBalances';
import * as walletApi from './wallet.api';
import { WALLET_ERROR_MESSAGES, WalletError } from './walletError';

vi.mock('./wallet.api');

const response: WalletBalancesResponse = {
  walletId: 'uuid',
  balances: [
    { code: 'USD', name: 'Dólar estadounidense', symbol: '$', amount: '1000.00' },
    { code: 'EUR', name: 'Euro', symbol: '€', amount: '0.00' },
    { code: 'ARS', name: 'Peso argentino', symbol: '$', amount: '0.00' },
  ],
};

describe('useBalances', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(walletApi.getBalances).mockResolvedValue(response);
  });

  it('arranca en loading y pasa a success con el ViewModel de los saldos', async () => {
    const { result } = renderHook(() => useBalances());
    expect(result.current.state).toEqual({ status: 'loading' });

    await waitFor(() => expect(result.current.state.status).toBe('success'));
    const state = result.current.state;
    if (state.status !== 'success') throw new Error('se esperaba success');
    expect(state.data.hasFunds).toBe(true);
    expect(state.data.balances[0]).toMatchObject({ code: 'USD', amount: '1000.00' });
  });

  it('si falla pasa a error con el mensaje de la billetera', async () => {
    vi.mocked(walletApi.getBalances).mockRejectedValue(
      new WalletError('NETWORK_ERROR', WALLET_ERROR_MESSAGES.NETWORK_ERROR),
    );
    const { result } = renderHook(() => useBalances());

    await waitFor(() => expect(result.current.state.status).toBe('error'));
    expect(result.current.state).toEqual({
      status: 'error',
      message: WALLET_ERROR_MESSAGES.NETWORK_ERROR,
    });
  });

  it('un error inesperado muestra el mensaje genérico, nunca el texto técnico', async () => {
    vi.mocked(walletApi.getBalances).mockRejectedValue(new Error('TypeError: x is undefined'));
    const { result } = renderHook(() => useBalances());

    await waitFor(() => expect(result.current.state.status).toBe('error'));
    expect(result.current.state).toEqual({
      status: 'error',
      message: WALLET_ERROR_MESSAGES.UNKNOWN,
    });
  });

  it('reload vuelve a loading (descarta lo anterior) y se recupera del error', async () => {
    vi.mocked(walletApi.getBalances).mockRejectedValueOnce(
      new WalletError('NETWORK_ERROR', WALLET_ERROR_MESSAGES.NETWORK_ERROR),
    );
    const { result } = renderHook(() => useBalances());
    await waitFor(() => expect(result.current.state.status).toBe('error'));

    act(() => result.current.reload());
    expect(result.current.state).toEqual({ status: 'loading' });

    await waitFor(() => expect(result.current.state.status).toBe('success'));
    expect(walletApi.getBalances).toHaveBeenCalledTimes(2);
  });

  it('al desmontar cancela la petición en vuelo', async () => {
    vi.mocked(walletApi.getBalances).mockReturnValue(new Promise(() => undefined));
    const { unmount } = renderHook(() => useBalances());

    const signal = vi.mocked(walletApi.getBalances).mock.calls[0][0] as AbortSignal;
    expect(signal.aborted).toBe(false);
    unmount();
    expect(signal.aborted).toBe(true);
  });
});
