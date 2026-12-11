import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { RateError } from '../../wallet/rateError';
import * as ratesApi from '../../wallet/rates.api';
import * as historyApi from '../ratesHistory.api';
import { PairCard } from './PairCard';

vi.mock('../../wallet/rates.api');
vi.mock('../ratesHistory.api', async (importOriginal) => {
  const original = await importOriginal<typeof historyApi>();
  return { ...original, getRateHistory: vi.fn() };
});

const range = { startDate: '2026-11-08', endDate: '2026-12-07' };

function rateOf(rate: number) {
  return {
    from: 'USD' as const,
    to: 'EUR' as const,
    rate,
    provider: 'frankfurter',
    respondedAt: '2026-12-07T15:00:00.000Z',
  };
}

function historyWith(variationPercentage: number): historyApi.RateHistory {
  return {
    from: 'USD',
    to: 'EUR',
    startDate: range.startDate,
    endDate: range.endDate,
    provider: 'frankfurter',
    points: [
      { date: '2026-11-08', rate: 0.9 },
      { date: '2026-12-07', rate: 0.92 },
    ],
    summary: {
      initialRate: 0.9,
      finalRate: 0.92,
      minRate: 0.9,
      maxRate: 0.92,
      variationPercentage,
    },
  };
}

function renderCard(props: { selected?: boolean; onSelect?: () => void } = {}) {
  const onSelect = props.onSelect ?? vi.fn();
  render(
    <PairCard
      from="USD"
      to="EUR"
      range={range}
      selected={props.selected ?? false}
      onSelect={onSelect}
    />,
  );
  return { onSelect };
}

describe('PairCard', () => {
  beforeEach(() => {
    vi.mocked(ratesApi.getRate).mockReset();
    vi.mocked(ratesApi.getRate).mockResolvedValue(rateOf(0.92307));
    vi.mocked(historyApi.getRateHistory).mockReset();
    vi.mocked(historyApi.getRateHistory).mockResolvedValue(historyWith(0.67));
  });

  it('muestra el par, la tasa actual y la variación del período que manda el back', async () => {
    renderCard();

    expect(await screen.findByText('0,9231')).toBeInTheDocument();
    expect(await screen.findByText('+0,67 %')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /USD.*EUR/ })).toBeInTheDocument();
  });

  it('pide el historial del par con el período que recibe', async () => {
    renderCard();
    await screen.findByText('+0,67 %');

    const [from, to, receivedRange] = vi.mocked(historyApi.getRateHistory).mock.calls[0];
    expect([from, to]).toEqual(['USD', 'EUR']);
    expect(receivedRange).toEqual(range);
  });

  it('una variación negativa se muestra con su signo', async () => {
    vi.mocked(historyApi.getRateHistory).mockResolvedValue(historyWith(-1.09));
    renderCard();

    expect(await screen.findByText('-1,09 %')).toBeInTheDocument();
  });

  it('con una tasa chica muestra los decimales necesarios', async () => {
    vi.mocked(ratesApi.getRate).mockResolvedValue(rateOf(0.00078));
    renderCard();

    expect(await screen.findByText('0,000780')).toBeInTheDocument();
  });

  it('mientras carga muestra puntos suspensivos en lugar de números', () => {
    vi.mocked(ratesApi.getRate).mockReturnValue(new Promise(() => {}));
    vi.mocked(historyApi.getRateHistory).mockReturnValue(new Promise(() => {}));
    renderCard();

    expect(screen.getByTestId('pair-badge')).toHaveTextContent('…');
  });

  it('si falla el historial muestra un guion y no inventa la variación', async () => {
    vi.mocked(historyApi.getRateHistory).mockRejectedValue(
      new historyApi.RateHistoryError('FX_HISTORY_UNAVAILABLE'),
    );
    renderCard();

    expect(await screen.findByText('0,9231')).toBeInTheDocument();
    expect(await screen.findByText('—')).toBeInTheDocument();
    expect(screen.getByTestId('pair-badge')).toHaveTextContent('—');
  });

  it('si no hay datos en el período muestra un guion en la insignia', async () => {
    vi.mocked(historyApi.getRateHistory).mockResolvedValue({
      ...historyWith(0),
      points: [],
      summary: null,
    });
    renderCard();

    await screen.findByText('0,9231');
    expect(screen.getByTestId('pair-badge')).toHaveTextContent('—');
  });

  it('si falla la tasa actual muestra un guion en lugar del número', async () => {
    vi.mocked(ratesApi.getRate).mockRejectedValue(
      new RateError('FX_PROVIDERS_UNAVAILABLE', 'No disponible'),
    );
    renderCard();

    expect(await screen.findByText('+0,67 %')).toBeInTheDocument();
    expect(screen.queryByText('0,9231')).not.toBeInTheDocument();
    expect(screen.getByText('—')).toBeInTheDocument();
  });

  it('al tocarla avisa con las dos monedas del par', async () => {
    const user = userEvent.setup();
    const { onSelect } = renderCard();
    await screen.findByText('+0,67 %');

    await user.click(screen.getByRole('button'));
    expect(onSelect).toHaveBeenCalledOnce();
    expect(onSelect).toHaveBeenCalledWith('USD', 'EUR');
  });

  it('aria-pressed refleja si es el par elegido', async () => {
    renderCard({ selected: true });
    await screen.findByText('+0,67 %');

    expect(screen.getByRole('button')).toHaveAttribute('aria-pressed', 'true');
  });
});
