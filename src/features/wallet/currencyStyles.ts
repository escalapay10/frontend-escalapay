import type { Currency } from '../../types';

// Colores por moneda, compartidos por las tarjetas de saldo y la lista de tasas para que
// USD / EUR / ARS se reconozcan con el mismo color en todo el dashboard.
// Las clases están escritas completas (no armadas con template strings) para que
// Tailwind las detecte al compilar.

export const CURRENCY_STYLES: Record<Currency, { card: string; badge: string; dot: string }> = {
  USD: { card: 'bg-emerald-50', badge: 'bg-emerald-100 text-emerald-700', dot: 'bg-emerald-500' },
  EUR: { card: 'bg-blue-50', badge: 'bg-blue-100 text-blue-700', dot: 'bg-blue-500' },
  ARS: { card: 'bg-sky-50', badge: 'bg-sky-100 text-sky-700', dot: 'bg-sky-500' },
};
