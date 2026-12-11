import type { Currency, Money } from '../../types';

/**
 * Mínimos para cotizar (contrato de POST /api/quotes, Backend 2). Se aplican al importe
 * ingresado, ANTES de descontar la comisión. El front los valida en vivo para avisar antes de
 * llamar al backend; el backend los vuelve a validar (QUOTE_AMOUNT_BELOW_MINIMUM).
 */
export const QUOTE_MINIMUM: Record<Currency, Money> = {
  USD: '5.00',
  EUR: '5.00',
  ARS: '10000.00',
};

/** Vigencia predeterminada de una cotización (QUOTE_TTL_SECONDS en el backend). */
export const QUOTE_TTL_SECONDS = 60;
