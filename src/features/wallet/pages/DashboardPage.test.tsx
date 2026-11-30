import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { BalancesState } from '../useBalances';
import { useBalances } from '../useBalances';
import DashboardPage from './DashboardPage';

vi.mock('../useBalances');

const reload = vi.fn();

function showState(state: BalancesState) {
  vi.mocked(useBalances).mockReturnValue({ state, reload });
  render(
    <MemoryRouter>
      <DashboardPage />
    </MemoryRouter>,
  );
}

const view = (usd: string) => ({
  walletId: 'uuid',
  hasFunds: usd !== '0.00',
  balances: [
    { code: 'USD' as const, name: 'Dólar estadounidense', amount: usd, isZero: usd === '0.00' },
    { code: 'EUR' as const, name: 'Euro', amount: '0.00', isZero: true },
    { code: 'ARS' as const, name: 'Peso argentino', amount: '0.00', isZero: true },
  ],
});

describe('DashboardPage', () => {
  beforeEach(() => vi.clearAllMocks());

  it('mientras carga muestra un indicador accesible y ninguna tarjeta de saldo', () => {
    showState({ status: 'loading' });
    expect(screen.getByRole('status', { name: 'Cargando saldos' })).toBeInTheDocument();
    expect(screen.queryByText('USD')).not.toBeInTheDocument();
  });

  it('si falla muestra el error y permite reintentar', async () => {
    const user = userEvent.setup();
    showState({ status: 'error', message: 'No pudimos cargar tus saldos. Intentá de nuevo.' });

    expect(screen.getByRole('alert')).toHaveTextContent('No pudimos cargar tus saldos');
    await user.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('con fondos muestra las tres monedas formateadas, por ejemplo US$ 1.000,00', () => {
    showState({ status: 'success', data: view('1000.00') });
    expect(screen.getByText(/1\.000,00/)).toBeInTheDocument();
    expect(screen.getByText('USD')).toBeInTheDocument();
    expect(screen.getByText('EUR')).toBeInTheDocument();
    expect(screen.getByText('ARS')).toBeInTheDocument();
    expect(screen.queryByText(/Todavía no tenés fondos/)).not.toBeInTheDocument();
  });

  it('con todo en cero muestra las tres tarjetas y una aclaración (no un estado vacío)', () => {
    showState({ status: 'success', data: view('0.00') });
    expect(screen.getByText('USD')).toBeInTheDocument();
    expect(screen.getByText(/Todavía no tenés fondos/)).toBeInTheDocument();
  });
});
