import type { Currency, Money } from '../../types';

/**
 * Mínimo y máximo de cada depósito (contrato de POST /api/deposits, Backend 1: los dos límites
 * están permitidos, o sea, se puede depositar exactamente el mínimo o el máximo). El front los
 * valida para avisar antes de llamar al backend; el backend los vuelve a validar
 * (DEPOSIT_BELOW_MINIMUM y DEPOSIT_ABOVE_MAXIMUM).
 */
export const DEPOSIT_LIMITS: Record<Currency, { min: Money; max: Money }> = {
  USD: { min: '2.00', max: '5000.00' },
  EUR: { min: '2.00', max: '5000.00' },
  ARS: { min: '1500.00', max: '8000000.00' },
};
