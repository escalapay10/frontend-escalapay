import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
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
  render(
    <MemoryRouter>
      <WithdrawalForm balances={BALANCES} onRefreshBalances={onRefreshBalances} />
    </MemoryRouter>,
  );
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

  it('un error inesperado muestra un mensaje genérico en vez de romperse', async () => {
    const user = userEvent.setup();
    vi.mocked(createWithdrawal).mockRejectedValue(new Error('boom'));
    renderForm();

    await withdraw(user, '100');

    expect(await screen.findByRole('alert')).toHaveTextContent(OPERATION_ERROR_MESSAGES.UNKNOWN);
  });
});

describe('WithdrawalForm · respuesta desconocida (evita el descuento doble)', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  const keys = () =>
    vi.mocked(createWithdrawal).mock.calls.map(([request]) => request.idempotencyKey);

  it('bloquea moneda y monto: solo queda "Reintentar retiro", con aviso y link a movimientos', async () => {
    const user = userEvent.setup();
    vi.mocked(createWithdrawal).mockRejectedValueOnce(lost());
    const { onRefreshBalances } = renderForm();
    await withdraw(user, '100');

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('No sabemos si el retiro se realizó');
    expect(alert).toHaveTextContent(OPERATION_ERROR_MESSAGES.NETWORK_ERROR);
    expect(within(alert).getByRole('link', { name: 'Ver mis movimientos' })).toHaveAttribute(
      'href',
      '/transactions',
    );
    expect(screen.getByLabelText('Moneda')).toBeDisabled();
    expect(screen.getByLabelText('Monto a retirar')).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Reintentar retiro' })).toBeEnabled();
    expect(
      screen.getByText('Los datos quedan bloqueados hasta saber si el retiro se realizó.'),
    ).toBeInTheDocument();
    // no sabemos si se hizo: se vuelven a pedir los saldos para mostrar el real
    expect(onRefreshBalances).toHaveBeenCalledOnce();
  });

  it('"Reintentar retiro" usa LA MISMA clave sin volver a abrir la confirmación, y al confirmarse se desbloquea', async () => {
    const user = userEvent.setup();
    vi.mocked(createWithdrawal)
      .mockRejectedValueOnce(lost())
      .mockRejectedValueOnce(lost())
      .mockResolvedValueOnce(WITHDRAWAL);
    renderForm();
    await withdraw(user, '100');
    await screen.findByRole('alert');

    await user.click(screen.getByRole('button', { name: 'Reintentar retiro' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No sabemos si el retiro se realizó',
    );

    await user.click(screen.getByRole('button', { name: 'Reintentar retiro' }));
    expect(await screen.findByRole('status')).toHaveTextContent('Retiro realizado');

    const [first, second, third] = keys();
    expect(second).toBe(first);
    expect(third).toBe(first);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Monto a retirar')).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Retirar' })).toBeInTheDocument();
  });

  it('si el reintento dice que NO se hizo, se desbloquea pero sigue pidiendo revisar los movimientos', async () => {
    const user = userEvent.setup();
    vi.mocked(createWithdrawal)
      .mockRejectedValueOnce(lost())
      .mockRejectedValueOnce(insufficient())
      .mockResolvedValueOnce(WITHDRAWAL);
    renderForm();
    await withdraw(user, '100');
    await screen.findByRole('alert');
    await user.click(screen.getByRole('button', { name: 'Reintentar retiro' }));

    const alert = await screen.findByText(/No se realizó el retiro/);
    const box = alert.closest('[role="alert"]') as HTMLElement;
    expect(box).toHaveTextContent(OPERATION_ERROR_MESSAGES.INSUFFICIENT_FUNDS);
    expect(box).toHaveTextContent(
      'Como antes no tuvimos respuesta, revisá tus movimientos antes de retirar de nuevo.',
    );
    expect(within(box).getByRole('link', { name: 'Ver mis movimientos' })).toBeInTheDocument();
    expect(screen.getByLabelText('Monto a retirar')).toBeEnabled();

    // Respuesta definitiva: el próximo retiro es otro, con clave nueva
    await withdraw(user, '50');
    await screen.findByRole('status');
    const [first, , next] = keys();
    expect(next).not.toBe(first);
  });

  it('un error definitivo sin respuesta perdida previa no muestra el aviso de movimientos', async () => {
    const user = userEvent.setup();
    vi.mocked(createWithdrawal).mockRejectedValueOnce(insufficient());
    renderForm();
    await withdraw(user, '100');

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('No pudimos realizar el retiro');
    expect(alert).not.toHaveTextContent('revisá tus movimientos');
    expect(within(alert).queryByRole('link')).not.toBeInTheDocument();
  });
});
