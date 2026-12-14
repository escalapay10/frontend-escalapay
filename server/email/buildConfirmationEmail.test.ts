// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { buildConfirmationEmail } from './buildConfirmationEmail.js';
import type {
  BalanceConfirmationData,
  PurchaseConfirmationData,
} from './transactionEmail.schema.js';

const common = {
  to: 'ana@correo.com',
  userName: 'Ana',
  transactionId: '3f1c2a4e-8b7d-4c6e-9a1b-2d3e4f5a6b7c',
  completedAt: '2026-12-14T15:00:00.000Z',
};

const deposit: BalanceConfirmationData = {
  ...common,
  type: 'DEPOSIT',
  currency: 'USD',
  amount: '250.50',
};

const buy: PurchaseConfirmationData = {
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

describe('buildConfirmationEmail', () => {
  it('depósito: asunto, destinatario y datos en texto y en HTML', () => {
    const email = buildConfirmationEmail(deposit);
    expect(email.to).toBe('ana@correo.com');
    expect(email.subject).toBe('EscalaPay | Confirmación de depósito');
    expect(email.text).toContain('Importe acreditado: 250.50 USD');
    expect(email.text).toContain(common.transactionId);
    expect(email.html).toContain('Tu depósito se completó');
  });

  it('retiro usa la misma plantilla con su propio texto', () => {
    const email = buildConfirmationEmail({ ...deposit, type: 'WITHDRAWAL' });
    expect(email.subject).toBe('EscalaPay | Confirmación de retiro');
    expect(email.text).toContain('Importe descontado: 250.50 USD');
  });

  it('compra: asunto, importe comprado, comisión, tasa y proveedor', () => {
    const email = buildConfirmationEmail(buy);
    expect(email.subject).toBe('EscalaPay | Confirmación de compra de divisas');
    expect(email.text).toContain('Compraste: 91.08 EUR');
    expect(email.text).toContain('Comisión incluida (1 %): 1.00 USD');
    expect(email.text).toContain('Tasa aplicada: 1 USD = 0.92 EUR');
    expect(email.text).toContain('Proveedor: Frankfurter');
    expect(email.text).toContain(buy.quoteId);
  });

  it('escapa el HTML: un nombre con código no se mete en el email', () => {
    const attack = '<script>alert(1)</script>';
    const email = buildConfirmationEmail({ ...deposit, userName: attack });
    expect(email.html).not.toContain(attack);
    expect(email.html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
  });
});
