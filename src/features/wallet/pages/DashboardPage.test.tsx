import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useAuth } from '../../auth/useAuth';
import type { BalancesState } from '../useBalances';
import { useBalances } from '../useBalances';
import type { RateState } from '../useRate';
import { useRate } from '../useRate';
import DashboardPage from './DashboardPage';

vi.mock('../useBalances');
vi.mock('../useRate');
vi.mock('../../auth/useAuth');

const reload = vi.fn();
const reloadRate = vi.fn();

const rateOk: RateState = {
  status: 'success',
  data: {
    from: 'USD',
    to: 'ARS',
    rate: 1050.25,
    provider: 'frankfurter',
    respondedAt: new Date().toISOString(),
  },
};

// rateState = estado del par USD/ARS (fila de tasas y total);
// otherRates = estado de los otros pares (EUR/ARS y USD/EUR).
function showState(
  state: BalancesState,
  rateState: RateState = rateOk,
  otherRates: RateState = rateOk,
  // null: el backend no mandó nombre (un undefined acá tomaría el valor por defecto)
  name: string | null = 'Matías García',
) {
  vi.mocked(useAuth).mockReturnValue({
    user: { id: 'u1', email: 'matias@escalapay.com', name: name as string },
  } as ReturnType<typeof useAuth>);
  vi.mocked(useBalances).mockReturnValue({ state, reload });
  vi.mocked(useRate).mockImplementation((from, to) => ({
    state: from === 'USD' && to === 'ARS' ? rateState : otherRates,
    reload: reloadRate,
  }));
  render(
    <MemoryRouter>
      <DashboardPage />
    </MemoryRouter>,
  );
}

// El total repite los montos en las tres monedas: para no confundirlos con las tarjetas de
// saldo se busca dentro de cada sección.
const saldos = () => within(screen.getByRole('region', { name: 'Mis saldos' }));
const total = () =>
  within(screen.getByRole('region', { name: 'Valor total estimado de tu wallet' }));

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

  it('saluda al usuario por su primer nombre', () => {
    showState({ status: 'success', data: view('1000.00') });
    expect(screen.getByRole('heading', { name: '¡Hola, Matías!' })).toBeInTheDocument();
  });

  it.each([
    ['sin nombre', null],
    ['con nombre vacío', '   '],
  ])('%s, saluda sin nombre en vez de romperse', (_, name) => {
    showState({ status: 'success', data: view('1000.00') }, rateOk, rateOk, name);
    expect(screen.getByRole('heading', { name: '¡Hola!' })).toBeInTheDocument();
  });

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

  it('con fondos muestra las tres monedas con su código, por ejemplo USD 1.000,00', () => {
    showState({ status: 'success', data: view('1000.00') });
    // Las tres con el código adelante, sin símbolos (antes eran "US$" y "$")
    expect(saldos().getByText(/^USD\s1\.000,00$/)).toBeInTheDocument();
    expect(saldos().getByText(/^EUR\s0,00$/)).toBeInTheDocument();
    expect(saldos().getByText(/^ARS\s0,00$/)).toBeInTheDocument();
    expect(saldos().queryByText(/US\$|\$\s/)).not.toBeInTheDocument();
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

  it('muestra el valor total estimado en pesos, dólares y euros', () => {
    // 1000 USD × 1050,25 = 1.050.250,00 ARS; y con esa misma tasa para los otros pares,
    // el total expresado en USD y en EUR vuelve a dar 1.000,00.
    showState({ status: 'success', data: view('1000.00') });
    expect(total().getByText(/ARS\s1\.050\.250,00/)).toBeInTheDocument();
    expect(total().getByText(/USD\s1\.000,00/)).toBeInTheDocument();
    // formatMoney (es-AR) escribe el euro como "EUR", no como "€"
    expect(total().getByText(/EUR\s1\.000,00/)).toBeInTheDocument();
  });

  it('si falta una tasa que hace falta, el total no se inventa: muestra un guion', () => {
    showState({ status: 'success', data: view('1000.00') }, { status: 'error', message: 'x' });
    expect(total().getAllByText('—').length).toBeGreaterThan(0);
    expect(total().getByText(/No pudimos calcular el total/)).toBeInTheDocument();
  });

  it('muestra la tasa real que devuelve el back', () => {
    showState({ status: 'success', data: view('1000.00') });
    expect(screen.getByText('1.050,2500 ARS')).toBeInTheDocument();
    expect(screen.getByText(/consultado hace instantes/)).toBeInTheDocument();
  });

  it('muestra las operaciones rápidas y las tasas del dólar con su botón para cotizar', () => {
    showState({ status: 'success', data: view('1000.00') });
    for (const label of ['Depositar', 'Comprar', 'Retirar']) {
      expect(screen.getByRole('link', { name: label })).toBeInTheDocument();
    }
    expect(screen.queryByRole('link', { name: 'Intercambiar' })).not.toBeInTheDocument();
    expect(screen.getAllByText('1 USD equivale a')).toHaveLength(2);
    // Lleva directo a la compra: /operations solo abre la primera pestaña (Depositar)
    expect(screen.getByRole('link', { name: 'Cotizar ahora' })).toHaveAttribute(
      'href',
      '/operations?tab=comprar',
    );
  });

  it('mientras carga la tasa muestra su propio indicador', () => {
    showState({ status: 'success', data: view('1000.00') }, { status: 'loading' });
    expect(screen.getByRole('status', { name: 'Cargando USD/ARS' })).toBeInTheDocument();
  });

  it('si falla la tasa los saldos se siguen viendo y se puede reintentar solo la tasa', async () => {
    const user = userEvent.setup();
    showState(
      { status: 'success', data: view('1000.00') },
      { status: 'error', message: 'No pudimos obtener una tasa de cambio confiable.' },
    );

    expect(saldos().getByText(/1\.000,00/)).toBeInTheDocument();
    expect(screen.getByText('No disponible')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Reintentar USD/ARS' }));
    expect(reloadRate).toHaveBeenCalledTimes(1);
    expect(reload).not.toHaveBeenCalled();
  });
});

describe('DashboardPage · orden', () => {
  it('primero los saldos, después las operaciones, el total estimado y las tasas', () => {
    showState({ status: 'success', data: view('1000.00') });
    const titles = [
      'Mis saldos',
      'Operaciones rápidas',
      'Valor total estimado de tu wallet',
      'Tasas de cambio',
    ].map((name) => screen.getByRole('region', { name }));

    // compareDocumentPosition: cada sección tiene que estar DESPUÉS de la anterior en la página
    for (let index = 1; index < titles.length; index++) {
      const position = titles[index - 1].compareDocumentPosition(titles[index]);
      expect(position & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    }
  });
});
