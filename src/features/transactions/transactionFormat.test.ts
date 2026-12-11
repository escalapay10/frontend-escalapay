import { describe, expect, it } from 'vitest';
import type { Transaction } from '../../types';
import {
  transactionAmountText,
  transactionCurrencyText,
  transactionFeeText,
  transactionStatusLabel,
  transactionTypeLabel,
} from './transactionFormat';

/** Un movimiento completo (una conversión USD → ARS); cada test cambia solo lo que necesita. */
function makeTransaction(overrides: Partial<Transaction> = {}): Transaction {
  return {
    id: 'tx-1',
    type: 'BUY',
    status: 'COMPLETED',
    createdAt: '2026-12-08T15:00:00.000Z',
    sourceCurrency: 'USD',
    sourceAmount: '100.00',
    targetCurrency: 'ARS',
    targetAmount: '126249.75',
    feeAmount: '1.00',
    exchangeRate: 1275.25,
    provider: 'frankfurter',
    ...overrides,
  };
}

describe('transactionTypeLabel', () => {
  it('traduce los tres tipos del backend (BUY se muestra como Conversión)', () => {
    expect(transactionTypeLabel('DEPOSIT')).toBe('Depósito');
    expect(transactionTypeLabel('BUY')).toBe('Conversión');
    expect(transactionTypeLabel('WITHDRAWAL')).toBe('Retiro');
  });

  it('un tipo desconocido no rompe: se muestra como Movimiento', () => {
    expect(transactionTypeLabel('ALGO_NUEVO')).toBe('Movimiento');
  });
});

describe('transactionStatusLabel', () => {
  it('traduce los estados conocidos', () => {
    expect(transactionStatusLabel('COMPLETED')).toBe('Completado');
    expect(transactionStatusLabel('PENDING')).toBe('Pendiente');
    expect(transactionStatusLabel('FAILED')).toBe('Fallido');
  });

  it('un estado desconocido no rompe', () => {
    expect(transactionStatusLabel('ALGO_NUEVO')).toBe('Estado desconocido');
  });
});

describe('transactionAmountText', () => {
  it('depósito: muestra solo lo que entra, con +', () => {
    const text = transactionAmountText(
      makeTransaction({
        type: 'DEPOSIT',
        sourceCurrency: null,
        sourceAmount: null,
        targetCurrency: 'USD',
        targetAmount: '1000.00',
        feeAmount: '0.00',
      }),
    );
    expect(text.startsWith('+ ')).toBe(true);
    expect(text).toContain('1.000,00');
    expect(text).not.toContain('—');
  });

  it('retiro: muestra solo lo que sale, con -, aunque el destino venga null', () => {
    const text = transactionAmountText(
      makeTransaction({
        type: 'WITHDRAWAL',
        targetCurrency: null,
        targetAmount: null,
        sourceAmount: '50.00',
        feeAmount: '0.00',
      }),
    );
    expect(text.startsWith('- ')).toBe(true);
    expect(text).toContain('50,00');
    expect(text).not.toContain('—');
  });

  it('conversión: muestra origen y destino separados por una flecha', () => {
    const text = transactionAmountText(makeTransaction());
    expect(text).toContain('100,00');
    expect(text).toContain('→');
    expect(text).toContain('126.249,75');
  });

  it('si falta un dato que el tipo necesita, muestra un guion y nunca "null"', () => {
    const text = transactionAmountText(
      makeTransaction({ type: 'DEPOSIT', targetCurrency: null, targetAmount: null }),
    );
    expect(text).toBe('+ —');
    expect(text).not.toContain('null');
  });

  it('un tipo desconocido muestra un guion', () => {
    const unknown = makeTransaction({ type: 'ALGO_NUEVO' as unknown as Transaction['type'] });
    expect(transactionAmountText(unknown)).toBe('—');
  });

  it('el monto es solo el número: la moneda va en su propia columna', () => {
    const deposit = makeTransaction({
      type: 'DEPOSIT',
      sourceCurrency: null,
      sourceAmount: null,
      targetCurrency: 'USD',
      targetAmount: '1000.00',
    });
    const withdrawal = makeTransaction({
      type: 'WITHDRAWAL',
      targetCurrency: null,
      targetAmount: null,
      sourceAmount: '50.00',
    });

    expect(transactionAmountText(deposit)).toBe('+ 1.000,00');
    expect(transactionAmountText(withdrawal)).toBe('- 50,00');
    expect(transactionAmountText(makeTransaction())).toBe('100,00 → 126.249,75');
    // ningún monto trae símbolo ni código de moneda
    for (const text of [
      transactionAmountText(deposit),
      transactionAmountText(withdrawal),
      transactionAmountText(makeTransaction()),
    ]) {
      expect(text).not.toMatch(/USD|US\$|ARS|EUR|\$|€/);
    }
  });
});

describe('transactionCurrencyText', () => {
  it('depósito: la moneda de destino (lo que entra)', () => {
    const deposit = makeTransaction({
      type: 'DEPOSIT',
      sourceCurrency: null,
      sourceAmount: null,
      targetCurrency: 'EUR',
      targetAmount: '200.00',
    });
    expect(transactionCurrencyText(deposit)).toBe('EUR');
  });

  it('retiro: la moneda de origen (lo que sale), aunque el destino venga null', () => {
    const withdrawal = makeTransaction({
      type: 'WITHDRAWAL',
      sourceCurrency: 'ARS',
      targetCurrency: null,
      targetAmount: null,
    });
    expect(transactionCurrencyText(withdrawal)).toBe('ARS');
  });

  it('conversión: origen y destino separados por una flecha', () => {
    expect(transactionCurrencyText(makeTransaction())).toBe('USD → ARS');
  });

  it('si falta la moneda que el tipo necesita, muestra un guion y nunca "null"', () => {
    const withdrawal = makeTransaction({ type: 'WITHDRAWAL', sourceCurrency: null });
    expect(transactionCurrencyText(withdrawal)).toBe('—');
    expect(transactionCurrencyText(makeTransaction({ sourceCurrency: null }))).toBe('— → ARS');
    expect(transactionCurrencyText(withdrawal)).not.toContain('null');
  });

  it('un tipo desconocido muestra un guion', () => {
    const unknown = makeTransaction({ type: 'ALGO_NUEVO' as unknown as Transaction['type'] });
    expect(transactionCurrencyText(unknown)).toBe('—');
  });
});

describe('transactionFeeText', () => {
  it('sin comisión ("0.00") no devuelve nada', () => {
    expect(transactionFeeText(makeTransaction({ feeAmount: '0.00' }))).toBeNull();
  });

  it('tampoco si el backend manda el cero como número', () => {
    const asNumber = makeTransaction({ feeAmount: 0 as unknown as string });
    expect(transactionFeeText(asNumber)).toBeNull();
  });

  it('con comisión la muestra formateada', () => {
    expect(transactionFeeText(makeTransaction({ feeAmount: '1.00' }))).toContain('1,00');
  });

  it('sin moneda de origen no hay en qué moneda mostrarla', () => {
    expect(
      transactionFeeText(makeTransaction({ feeAmount: '1.00', sourceCurrency: null })),
    ).toBeNull();
  });
});
