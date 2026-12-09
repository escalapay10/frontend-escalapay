import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Withdrawal } from '../../../types';
import type { BalanceViewModel } from '../../wallet/balances.viewmodel';
import { OPERATION_ERROR_MESSAGES, OperationError } from '../operationError';
import { createWithdrawal } from '../withdrawals.api';
import { WithdrawalForm } from './WithdrawalForm';

vi.mock('../withdrawals.api');

const BALANCES: BalanceViewModel[] = [
  { code: 'USD', name: 'Dólar estadounidense', amount: '1000.00', isZero: false },
  { code: 'EUR', name: 'Euro', amount: '0.00', isZero: true },
  { code: 'ARS', name: 'Peso argentino', amount: '0.00', isZero: true },
];

const WITHDRAWAL: Withdrawal = {
  transactionId: '550e8400-e29b-41d4-a716-446655440001',
  type: 'WITHDRAWAL',
  currency: 'USD',
  amount: '100.00',
  feeAmount: '0.00',
  totalDebited: '100.00',
  status: 'COMPLETED',
  createdAt: '2026-11-26T16:30:00.000Z',
};

const lost = () => new OperationError('NETWORK_ERROR', OPERATION_ERROR_MESSAGES.NETWORK_ERROR);
const insufficient = () =>
  new OperationError('INSUFFICIENT_FUNDS', OPERATION_ERROR_MESSAGES.INSUFFICIENT_FUNDS);

type User = ReturnType<typeof userEvent.setup>;

function renderForm(onRefreshBalances = vi.fn()) {
  render(<WithdrawalForm balances={BALANCES} onRefreshBalances={onRefreshBalances} />);
  return { onRefreshBalances, section: screen.getByRole('region', { name: 'Retirar dinero' }) };
}

async function typeAmount(user: User, amount: string) {
  const input = screen.getByLabelText('Monto a retirar');
  await user.clear(input);
  await user.type(input, amount);
}

/** Escribe el monto, toca "Retirar" y confirma en el diálogo. */
async function withdraw(user: User, amount: string) {
  await typeAmount(user, amount);
  await user.click(screen.getByRole('button', { name: 'Retirar' }));
  const dialog = screen.getByRole('dialog', { name: '¿Confirmás el retiro?' });
  await user.click(within(dialog).getByRole('button', { name: 'Retirar' }));
}

describe('WithdrawalForm', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('muestra el saldo disponible de la moneda elegida', async () => {
    const user = userEvent.setup();
    renderForm();

    expect(screen.getByText(/Saldo disponible: .*1\.000,00/)).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText('Moneda'), 'EUR');
    expect(screen.getByText(/Saldo disponible: .*0,00/)).toBeInTheDocument();
  });

  it('un monto inválido muestra el error, no abre la confirmación y NO llama al backend', async () => {
    const user = userEvent.setup();
    renderForm();

    await typeAmount(user, '1.500,50');
    await user.click(screen.getByRole('button', { name: 'Retirar' }));

    expect(screen.getByText(/Ingresá un monto válido/)).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(createWithdrawal).not.toHaveBeenCalled();
  });

  it('un monto vacío pide ingresarlo', async () => {
    const user = userEvent.setup();
    renderForm();

    await user.click(screen.getByRole('button', { name: 'Retirar' }));

    expect(screen.getByText('Ingresá un monto.')).toBeInTheDocument();
    expect(createWithdrawal).not.toHaveBeenCalled();
  });

  it('pide confirmar con el monto formateado; cancelar no llama al backend', async () => {
    const user = userEvent.setup();
    renderForm();

    await typeAmount(user, '100');
    await user.click(screen.getByRole('button', { name: 'Retirar' }));

    const dialog = screen.getByRole('dialog', { name: '¿Confirmás el retiro?' });
    expect(within(dialog).getByText(/100,00/)).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Cancelar' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(createWithdrawal).not.toHaveBeenCalled();
  });

  it('al confirmar envía el monto normalizado con una clave de idempotencia, muestra el comprobante y avisa para refrescar saldos', async () => {
    const user = userEvent.setup();
    vi.mocked(createWithdrawal).mockResolvedValue({
      ...WITHDRAWAL,
      amount: '1500.50',
      totalDebited: '1500.50',
    });
    const { onRefreshBalances } = renderForm();

    await withdraw(user, '1500,5');

    expect(createWithdrawal).toHaveBeenCalledWith({
      currency: 'USD',
      amount: '1500.50',
      idempotencyKey: expect.any(String),
    });
    expect(await screen.findByRole('status')).toHaveTextContent(/Retiro realizado/);
    expect(screen.getByRole('status')).toHaveTextContent(/1\.500,50/);
    expect(onRefreshBalances).toHaveBeenCalledTimes(1);
    expect(screen.getByLabelText('Monto a retirar')).toHaveValue('');
  });

  it('mientras el retiro está en curso deshabilita los campos y el botón (evita doble envío)', async () => {
    const user = userEvent.setup();
    let finish!: () => void;
    vi.mocked(createWithdrawal).mockReturnValue(
      new Promise((resolve) => {
        finish = () => resolve(WITHDRAWAL);
      }),
    );
    const { section } = renderForm();

    await withdraw(user, '100');

    expect(screen.getByLabelText('Monto a retirar')).toBeDisabled();
    expect(screen.getByLabelText('Moneda')).toBeDisabled();
    expect(within(section).getByRole('button', { name: 'Retirar' })).toBeDisabled();
    expect(createWithdrawal).toHaveBeenCalledTimes(1);

    finish();
    expect(await screen.findByRole('status')).toBeInTheDocument();
  });

  it('con una respuesta definitiva de error muestra el mensaje y el siguiente intento usa una clave NUEVA', async () => {
    const user = userEvent.setup();
    vi.mocked(createWithdrawal).mockRejectedValueOnce(insufficient()).mockResolvedValue(WITHDRAWAL);
    const { onRefreshBalances } = renderForm();

    await withdraw(user, '100');
    expect(await screen.findByRole('alert')).toHaveTextContent(
      OPERATION_ERROR_MESSAGES.INSUFFICIENT_FUNDS,
    );
    expect(onRefreshBalances).not.toHaveBeenCalled(); // el retiro no se hizo: nada que refrescar

    await withdraw(user, '100');
    await screen.findByRole('status');

    const [first, second] = vi.mocked(createWithdrawal).mock.calls.map(([request]) => request);
    expect(first.idempotencyKey).not.toBe(second.idempotencyKey);
  });

  it('si la respuesta se pierde, reintentar CON LOS MISMOS DATOS reutiliza la clave; con otro monto usa una nueva', async () => {
    const user = userEvent.setup();
    vi.mocked(createWithdrawal)
      .mockRejectedValueOnce(lost())
      .mockRejectedValueOnce(lost())
      .mockResolvedValue(WITHDRAWAL);
    const { onRefreshBalances } = renderForm();

    await withdraw(user, '100');
    expect(await screen.findByRole('alert')).toHaveTextContent(/No pudimos confirmar/);
    // no sabemos si se hizo: se vuelven a pedir los saldos para no mostrar uno desactualizado
    expect(onRefreshBalances).toHaveBeenCalledTimes(1);

    await withdraw(user, '100,00'); // mismo importe escrito distinto: es la misma solicitud
    await screen.findByRole('alert');

    await withdraw(user, '50'); // otro monto: es un retiro nuevo
    await screen.findByRole('status');

    const [first, retry, changed] = vi
      .mocked(createWithdrawal)
      .mock.calls.map(([request]) => request);
    expect(retry.idempotencyKey).toBe(first.idempotencyKey);
    expect(changed.idempotencyKey).not.toBe(first.idempotencyKey);
  });

  it('un error inesperado muestra un mensaje genérico en vez de romperse', async () => {
    const user = userEvent.setup();
    vi.mocked(createWithdrawal).mockRejectedValue(new Error('boom'));
    renderForm();

    await withdraw(user, '100');

    expect(await screen.findByRole('alert')).toHaveTextContent(OPERATION_ERROR_MESSAGES.UNKNOWN);
  });
});
