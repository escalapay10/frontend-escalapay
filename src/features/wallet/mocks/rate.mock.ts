import type { Currency, Rate } from '../../../types';

// Tasas de mentira para el dashboard (FE-3), con el formato confirmado con Back:
// GET /api/rates?from=USD&to=ARS (rate number, respondedAt). Tipado como Rate para que coincida
// con el contrato compartido. Son las MISMAS tasas que usa el mock de cotizaciones, así el
// dashboard y la compra muestran números coherentes entre sí cuando VITE_USE_MOCKS=true.
const RATES: Record<Currency, Partial<Record<Currency, number>>> = {
  USD: { EUR: 0.92, ARS: 1050 },
  EUR: { USD: 1.087, ARS: 1141.5 },
  ARS: { USD: 0.000952, EUR: 0.000876 },
};

/** Tasa simulada del par pedido (1 si son la misma moneda). */
export function mockRateFor(from: Currency, to: Currency): Rate {
  return {
    from,
    to,
    rate: from === to ? 1 : (RATES[from][to] ?? 1),
    provider: 'frankfurter',
    respondedAt: new Date().toISOString(),
  };
}
