// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import { handleTransactionEmail } from './handleTransactionEmail.js';
import type { TransactionEmailDeps } from './handleTransactionEmail.js';

const SECRET = 'secreto-de-prueba';
const deposit = {
  type: 'DEPOSIT',
  to: 'ana@correo.com',
  userName: 'Ana',
  transactionId: '3f1c2a4e-8b7d-4c6e-9a1b-2d3e4f5a6b7c',
  completedAt: '2026-12-14T15:00:00.000Z',
  currency: 'USD',
  amount: '250.50',
};

function deps(overrides: Partial<TransactionEmailDeps> = {}): TransactionEmailDeps {
  return {
    secret: SECRET,
    from: 'escalapay10@gmail.com',
    send: vi.fn().mockResolvedValue('msg-123'),
    ...overrides,
  };
}

function post(body: unknown, auth: string | null = `Bearer ${SECRET}`): Request {
  const headers: Record<string, string> = { 'content-type': 'application/json' };
  if (auth !== null) headers.authorization = auth;
  return new Request('https://x.test/api/transaction-email', {
    method: 'POST',
    headers,
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

describe('handleTransactionEmail', () => {
  it('con secreto y datos válidos envía el email y responde 202 con el messageId', async () => {
    const d = deps();
    const response = await handleTransactionEmail(post(deposit), d);
    expect(response.status).toBe(202);
    expect(await response.json()).toEqual({ messageId: 'msg-123' });
    expect(d.send).toHaveBeenCalledOnce();
    const [email, from] = vi.mocked(d.send).mock.calls[0];
    expect(email).toMatchObject({
      to: 'ana@correo.com',
      subject: 'EscalaPay | Confirmación de depósito',
    });
    expect(from).toBe('escalapay10@gmail.com');
  });

  it('sin header o con otro secreto responde 401 y NO envía nada', async () => {
    for (const auth of [null, 'Bearer otro', SECRET, 'Bearer ']) {
      const d = deps();
      const response = await handleTransactionEmail(post(deposit, auth), d);
      expect(response.status).toBe(401);
      expect(d.send).not.toHaveBeenCalled();
    }
  });

  it('si falta configurar el secreto o el remitente responde 500 (nunca queda abierta)', async () => {
    expect((await handleTransactionEmail(post(deposit), deps({ secret: undefined }))).status).toBe(
      500,
    );
    expect((await handleTransactionEmail(post(deposit), deps({ from: '' }))).status).toBe(500);
  });

  it('un método distinto de POST responde 405', async () => {
    const request = new Request('https://x.test/api/transaction-email', { method: 'GET' });
    expect((await handleTransactionEmail(request, deps())).status).toBe(405);
  });

  it('un JSON roto o datos inválidos responden 400 con los errores por campo', async () => {
    expect((await handleTransactionEmail(post('{no es json'), deps())).status).toBe(400);

    const response = await handleTransactionEmail(post({ ...deposit, amount: 250.5 }), deps());
    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({
      code: 'VALIDATION_ERROR',
      errors: { amount: expect.any(Array) },
    });
  });

  it('si SES falla responde 502', async () => {
    const d = deps({ send: vi.fn().mockRejectedValue(new Error('SES caído')) });
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const response = await handleTransactionEmail(post(deposit), d);
    expect(response.status).toBe(502);
    expect(await response.json()).toMatchObject({ code: 'EMAIL_SEND_FAILED' });
  });
});
