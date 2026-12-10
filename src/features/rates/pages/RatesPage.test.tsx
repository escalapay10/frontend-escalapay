import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as ratesApi from '../../wallet/rates.api';
import { lastDaysRange } from '../dateRange';
import * as historyApi from '../ratesHistory.api';
import RatesPage from './RatesPage';

vi.mock('../../wallet/rates.api');
vi.mock('../ratesHistory.api', async (importOriginal) => {
  const original = await importOriginal<typeof historyApi>();
  return { ...original, getRateHistory: vi.fn() };
});

const history: historyApi.RateHistory = {
  from: 'USD',
  to: 'ARS',
  startDate: '2026-11-08',
  endDate: '2026-12-07',
  provider: 'frankfurter',
  points: [
    { date: '2026-11-08', rate: 1250.5 },
    { date: '2026-12-07', rate: 1275.25 },
  ],
  summary: {
    initialRate: 1250.5,
    finalRate: 1275.25,
    minRate: 1250.5,
    maxRate: 1275.25,
    variationPercentage: 1.98,
  },
};

const historyCalls = () => vi.mocked(historyApi.getRateHistory).mock.calls;

describe('RatesPage', () => {
  beforeEach(() => {
    vi.mocked(historyApi.getRateHistory).mockReset();
    vi.mocked(historyApi.getRateHistory).mockResolvedValue(history);
    vi.mocked(ratesApi.getRate).mockReset();
    vi.mocked(ratesApi.getRate).mockImplementation(async (from, to) => ({
      from,
      to,
      rate: 1275.25,
      provider: 'frankfurter',
      respondedAt: '2026-12-07T15:00:00.000Z',
    }));
  });

  it('muestra la tasa actual, el gráfico y el resumen de USD → ARS en 30 días', async () => {
    render(<RatesPage />);

    // La misma frase aparece también en la caja del gráfico: se busca solo en "Par de monedas".
    const pair = screen.getByRole('region', { name: 'Par de monedas' });
    expect(await within(pair).findByText('1 USD = 1.275,2500 ARS')).toBeInTheDocument();
    expect(
      await screen.findByRole('slider', { name: /Evolución de 1 USD en ARS/ }),
    ).toBeInTheDocument();
    // Las tarjetas de pares también muestran +1,98 %: el resumen se busca solo en "Histórico".
    const historico = screen.getByRole('region', { name: 'Histórico de tasas' });
    expect(within(historico).getByText('+1,98 %')).toBeInTheDocument();

    const usdArs = historyCalls().filter(([from, to]) => from === 'USD' && to === 'ARS');
    expect(usdArs.length).toBeGreaterThan(0);
    expect(usdArs[0][2]).toEqual(lastDaysRange(30));
  });

  it('al elegir 7 días vuelve a pedir el historial con ese rango', async () => {
    const user = userEvent.setup();
    render(<RatesPage />);
    await screen.findByRole('slider', { name: /Evolución/ });

    await user.click(screen.getByRole('button', { name: '7 días' }));
    await waitFor(() => expect(historyCalls().at(-1)?.[2]).toEqual(lastDaysRange(7)));
  });

  it('elegir la misma moneda en Desde intercambia el par', async () => {
    const user = userEvent.setup();
    render(<RatesPage />);

    await user.selectOptions(screen.getByLabelText('Desde'), 'ARS');
    expect(screen.getByLabelText('Desde')).toHaveValue('ARS');
    expect(screen.getByLabelText('Hacia')).toHaveValue('USD');
  });

  it('sin datos muestra el aviso del contrato', async () => {
    vi.mocked(historyApi.getRateHistory).mockResolvedValue({
      ...history,
      points: [],
      summary: null,
    });
    render(<RatesPage />);
    expect(
      await screen.findByText('No hay datos disponibles para este período.'),
    ).toBeInTheDocument();
  });

  it('un error muestra el mensaje y Reintentar vuelve a pedir', async () => {
    const user = userEvent.setup();
    // Las tarjetas de pares también piden historial: falla todo hasta que se reintenta.
    vi.mocked(historyApi.getRateHistory).mockRejectedValue(
      new historyApi.RateHistoryError('FX_HISTORY_UNAVAILABLE'),
    );
    render(<RatesPage />);

    expect(
      await screen.findByText(historyApi.RATE_HISTORY_ERROR_MESSAGES.FX_HISTORY_UNAVAILABLE),
    ).toBeInTheDocument();
    vi.mocked(historyApi.getRateHistory).mockResolvedValue(history);
    await user.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByRole('slider', { name: /Evolución/ })).toBeInTheDocument();
  });

  it('muestra las tres tarjetas de pares y marca la del par elegido', async () => {
    render(<RatesPage />);

    const group = screen.getByRole('group', { name: 'Pares frecuentes' });
    const cards = within(group).getAllByRole('button');
    expect(cards).toHaveLength(3);
    expect(cards.map((card) => card.getAttribute('aria-pressed'))).toEqual([
      'false',
      'true',
      'false',
    ]);
    await screen.findByRole('slider', { name: /Evolución de 1 USD en ARS/ });
  });

  it('tocar una tarjeta cambia el par de los selectores y del gráfico', async () => {
    const user = userEvent.setup();
    render(<RatesPage />);
    await screen.findByRole('slider', { name: /Evolución de 1 USD en ARS/ });

    const group = screen.getByRole('group', { name: 'Pares frecuentes' });
    await user.click(within(group).getAllByRole('button')[2]); // EUR → ARS

    expect(screen.getByLabelText('Desde')).toHaveValue('EUR');
    expect(screen.getByLabelText('Hacia')).toHaveValue('ARS');
    expect(
      await screen.findByRole('slider', { name: /Evolución de 1 EUR en ARS/ }),
    ).toBeInTheDocument();
  });
});
