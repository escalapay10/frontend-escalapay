import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AGO_REFRESH_MS } from '../rateTime';
import { RateCard } from './RateCard';

describe('RateCard', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-30T21:00:00.000Z'));
  });
  afterEach(() => vi.useRealTimers());

  it('muestra la tasa y el "hace X min" sube solo con el paso del tiempo', () => {
    render(
      <RateCard
        from="USD"
        to="ARS"
        rate={1050.25}
        provider="frankfurter"
        respondedAt="2026-11-30T21:00:00.000Z"
      />,
    );

    expect(screen.getByText(/1 USD = 1\.050,2500 ARS/)).toBeInTheDocument();
    expect(screen.getByText(/consultado hace instantes/)).toBeInTheDocument();

    // Pasan 3 minutos con la pantalla abierta: sin recargar, el texto se actualiza.
    act(() => vi.advanceTimersByTime(3 * AGO_REFRESH_MS));
    expect(screen.getByText(/consultado hace 3 min/)).toBeInTheDocument();
  });
});
