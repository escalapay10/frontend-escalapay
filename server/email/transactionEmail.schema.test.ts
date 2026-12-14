// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { parseOperationConfirmation } from './transactionEmail.schema';

const common = {
  to: 'ana@correo.com',
  userName: 'Ana',
  transactionId: '3f1c2a4e-8b7d-4c6e-9a1b-2d3e4f5a6b7c',
  completedAt: '2026-12-14T15:00:00.000Z',
};

const deposit = { ...common, type: 'DEPOSIT', currency: 'USD', amount: '250.50' };
const withdrawal = { ...common, type: 'WITHDRAWAL', currency: 'ARS', amount: '1000.00' };
const buy = {
  ...common,
  type: 'BUY',
  quoteId: '9b2e7c1d-4a5f-4e3b-8c6d-1a2b3c4d5e6f',
  sourceCurrency: 'USD',
  targetCurrency: 'EUR',
  sourceAmount: '100.00',
  feePercentage: 1,
  feeAmount: '1.00',
  amountToConvert: '99.00',
  exchangeRate: 0.92,
  targetAmount: '91.08',
  provider: 'frankfurter',
};

describe('parseOperationConfirmation', () => {
  it('acepta depósito, retiro y compra con los campos del back', () => {
    expect(parseOperationConfirmation(deposit).ok).toBe(true);
    expect(parseOperationConfirmation(withdrawal).ok).toBe(true);
    expect(parseOperationConfirmation(buy).ok).toBe(true);
  });

  it('recorta los espacios del email y del nombre', () => {
    const result = parseOperationConfirmation({
      ...deposit,
      to: ' ana@correo.com ',
      userName: ' Ana ',
    });
    expect(result).toMatchObject({ ok: true, data: { to: 'ana@correo.com', userName: 'Ana' } });
  });

  it('acepta la fecha con desfasaje horario (offset: true)', () => {
    expect(
      parseOperationConfirmation({ ...deposit, completedAt: '2026-12-14T12:00:00-03:00' }).ok,
    ).toBe(true);
  });

  it('rechaza un monto como number: los montos viajan como string', () => {
    const result = parseOperationConfirmation({ ...deposit, amount: 250.5 });
    expect(result).toMatchObject({ ok: false, errors: { amount: expect.any(Array) } });
  });

  it('exige exactamente 2 decimales en los montos', () => {
    for (const amount of ['250', '250.5', '250.505', '-5.00', '10,50', '']) {
      expect(parseOperationConfirmation({ ...deposit, amount }).ok).toBe(false);
    }
  });

  it('rechaza una moneda que no es USD, EUR ni ARS', () => {
    const result = parseOperationConfirmation({ ...deposit, currency: 'BTC' });
    expect(result).toMatchObject({ ok: false, errors: { currency: expect.any(Array) } });
  });

  it('rechaza un email inválido y un nombre vacío', () => {
    expect(parseOperationConfirmation({ ...deposit, to: 'no-es-un-email' })).toMatchObject({
      ok: false,
      errors: { to: expect.any(Array) },
    });
    expect(parseOperationConfirmation({ ...deposit, userName: '   ' })).toMatchObject({
      ok: false,
      errors: { userName: expect.any(Array) },
    });
  });

  it('rechaza un tipo de operación desconocido', () => {
    expect(parseOperationConfirmation({ ...deposit, type: 'TRANSFER' }).ok).toBe(false);
  });

  it('una compra sin sus datos propios no pasa aunque tenga los de un depósito', () => {
    expect(parseOperationConfirmation({ ...deposit, type: 'BUY' }).ok).toBe(false);
  });

  it('en la compra valida el proveedor, la comisión y la tasa', () => {
    expect(parseOperationConfirmation({ ...buy, provider: 'otro' }).ok).toBe(false);
    expect(parseOperationConfirmation({ ...buy, feePercentage: 100 }).ok).toBe(false);
    expect(parseOperationConfirmation({ ...buy, exchangeRate: 0 }).ok).toBe(false);
    expect(parseOperationConfirmation({ ...buy, quoteId: 'no-es-uuid' }).ok).toBe(false);
  });

  it('rechaza una fecha que no es ISO 8601', () => {
    expect(parseOperationConfirmation({ ...deposit, completedAt: '14/12/2026' }).ok).toBe(false);
  });

  it('un body vacío o que no es un objeto no rompe: devuelve errores', () => {
    expect(parseOperationConfirmation(undefined).ok).toBe(false);
    expect(parseOperationConfirmation('texto').ok).toBe(false);
    expect(parseOperationConfirmation({}).ok).toBe(false);
  });
});
