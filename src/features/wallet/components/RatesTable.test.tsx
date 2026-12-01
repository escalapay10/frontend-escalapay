import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { RateState } from '../useRate';
import { RatesTable } from './RatesTable';

const ok = (from: 'EUR', to: 'ARS' | 'USD', rate: number): RateState => ({
  status: 'success',
  data: { from, to, rate, provider: 'frankfurter', respondedAt: '2026-12-01T12:00:00.000Z' },
});

describe('RatesTable', () => {
  it('muestra cada par con su tasa formateada', () => {
    render(
      <RatesTable
        rows={[
          { from: 'EUR', to: 'ARS', state: ok('EUR', 'ARS', 1392.5), onRetry: vi.fn() },
          { from: 'EUR', to: 'USD', state: ok('EUR', 'USD', 1.092), onRetry: vi.fn() },
        ]}
      />,
    );

    // Cada fila se lee como "1 EUR equivale a <tasa> <moneda>": el número lleva su moneda.
    expect(screen.getAllByText('1 EUR equivale a')).toHaveLength(2);
    expect(screen.getByText('1.392,5000 ARS')).toBeInTheDocument();
    expect(screen.getByText('1,0920 USD')).toBeInTheDocument();
  });

  it('una fila que falla no rompe las otras y se reintenta sola', async () => {
    const user = userEvent.setup();
    const retryArs = vi.fn();
    const retryUsd = vi.fn();
    render(
      <RatesTable
        rows={[
          { from: 'EUR', to: 'ARS', state: { status: 'error', message: 'x' }, onRetry: retryArs },
          { from: 'EUR', to: 'USD', state: ok('EUR', 'USD', 1.092), onRetry: retryUsd },
        ]}
      />,
    );

    expect(screen.getByText('1,0920 USD')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Reintentar EUR/ARS' }));
    expect(retryArs).toHaveBeenCalledTimes(1);
    expect(retryUsd).not.toHaveBeenCalled();
  });

  it('mientras carga muestra un indicador accesible por par', () => {
    render(
      <RatesTable
        rows={[{ from: 'EUR', to: 'ARS', state: { status: 'loading' }, onRetry: vi.fn() }]}
      />,
    );
    expect(screen.getByRole('status', { name: 'Cargando EUR/ARS' })).toBeInTheDocument();
  });
});
