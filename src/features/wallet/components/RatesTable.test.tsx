import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { RateRow } from './RatesTable';
import { RatesTable } from './RatesTable';
import { AGO_REFRESH_MS } from '../rateTime';
import type { RateState } from '../useRate';

const ok = (
  from: 'USD',
  to: 'ARS' | 'EUR',
  rate: number,
  respondedAt = '2026-12-01T12:00:00.000Z',
): RateState => ({
  status: 'success',
  data: { from, to, rate, provider: 'frankfurter', respondedAt },
});

const renderRows = (rows: RateRow[]) =>
  render(
    <MemoryRouter>
      <RatesTable rows={rows} />
    </MemoryRouter>,
  );

describe('RatesTable', () => {
  afterEach(() => vi.useRealTimers());

  it('muestra cada par con su tasa formateada', () => {
    renderRows([
      { from: 'USD', to: 'ARS', state: ok('USD', 'ARS', 1275), onRetry: vi.fn() },
      { from: 'USD', to: 'EUR', state: ok('USD', 'EUR', 0.916), onRetry: vi.fn() },
    ]);

    // Cada fila se lee como "1 USD equivale a <tasa> <moneda>": el número lleva su moneda.
    expect(screen.getAllByText('1 USD equivale a')).toHaveLength(2);
    expect(screen.getByText('1.275,0000 ARS')).toBeInTheDocument();
    expect(screen.getByText('0,9160 EUR')).toBeInTheDocument();
  });

  it('tiene un botón "Cotizar ahora" que lleva directo a la compra', () => {
    renderRows([{ from: 'USD', to: 'ARS', state: ok('USD', 'ARS', 1275), onRetry: vi.fn() }]);
    expect(screen.getByRole('link', { name: 'Cotizar ahora' })).toHaveAttribute(
      'href',
      '/operations?tab=comprar',
    );
  });

  it('una fila que falla no rompe la otra y se reintenta sola', async () => {
    const user = userEvent.setup();
    const retryArs = vi.fn();
    const retryEur = vi.fn();
    renderRows([
      { from: 'USD', to: 'ARS', state: { status: 'error', message: 'x' }, onRetry: retryArs },
      { from: 'USD', to: 'EUR', state: ok('USD', 'EUR', 0.916), onRetry: retryEur },
    ]);

    expect(screen.getByText('0,9160 EUR')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Reintentar USD/ARS' }));
    expect(retryArs).toHaveBeenCalledTimes(1);
    expect(retryEur).not.toHaveBeenCalled();
  });

  it('mientras carga muestra un indicador accesible por par', () => {
    renderRows([{ from: 'USD', to: 'ARS', state: { status: 'loading' }, onRetry: vi.fn() }]);
    expect(screen.getByRole('status', { name: 'Cargando USD/ARS' })).toBeInTheDocument();
  });

  it('la franja de abajo muestra el proveedor y el "hace X min" sube solo con el tiempo', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-30T21:00:00.000Z'));
    renderRows([
      {
        from: 'USD',
        to: 'ARS',
        state: ok('USD', 'ARS', 1275, '2026-11-30T21:00:00.000Z'),
        onRetry: vi.fn(),
      },
    ]);

    expect(screen.getByText(/consultado hace instantes/)).toBeInTheDocument();
    expect(screen.getByText('Fuente: frankfurter')).toBeInTheDocument();

    // Pasan 3 minutos con la pantalla abierta: sin recargar, el texto se actualiza.
    act(() => vi.advanceTimersByTime(3 * AGO_REFRESH_MS));
    expect(screen.getByText(/consultado hace 3 min/)).toBeInTheDocument();
  });
});
