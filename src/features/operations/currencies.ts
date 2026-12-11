import type { Currency } from '../../types';

/** Monedas que se pueden operar, en el orden en que se muestran en los selectores. */
export const CURRENCY_OPTIONS: ReadonlyArray<{ code: Currency; name: string }> = [
  { code: 'USD', name: 'Dólar estadounidense' },
  { code: 'EUR', name: 'Euro' },
  { code: 'ARS', name: 'Peso argentino' },
];
