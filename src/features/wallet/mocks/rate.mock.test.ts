import { describe, expect, it } from 'vitest';
import { mockRateFor } from './rate.mock';

describe('mockRateFor', () => {
  it('devuelve una tasa distinta para cada par (antes USD→EUR mostraba la de ARS)', () => {
    expect(mockRateFor('USD', 'ARS')).toMatchObject({ from: 'USD', to: 'ARS', rate: 1050 });
    expect(mockRateFor('USD', 'EUR')).toMatchObject({ from: 'USD', to: 'EUR', rate: 0.92 });
    expect(mockRateFor('EUR', 'ARS')).toMatchObject({ from: 'EUR', to: 'ARS', rate: 1141.5 });
  });

  it('usa las mismas tasas que el mock de cotizaciones (1 USD = 0,92 EUR = 1050 ARS)', () => {
    // Así el dashboard y la compra muestran números coherentes con VITE_USE_MOCKS=true
    expect(mockRateFor('USD', 'EUR').rate * 1000).toBeCloseTo(920);
    expect(mockRateFor('USD', 'ARS').rate * 1000).toBeCloseTo(1_050_000);
  });

  it('respondedAt es "ahora", como con el backend real', () => {
    const before = Date.now();
    const { respondedAt } = mockRateFor('USD', 'EUR');
    expect(Date.parse(respondedAt)).toBeGreaterThanOrEqual(before);
  });
});
