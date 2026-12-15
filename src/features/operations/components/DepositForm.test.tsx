import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Deposit } from '../../../types';
import type { BalanceViewModel } from '../../wallet/balances.viewmodel';
import { createDeposit } from '../deposits.api';
import { DEPOSIT_ERROR_MESSAGES, OperationError } from '../operationError';
import { DepositForm } from './DepositForm';

vi.mock('../deposits.api');

const BALANCES: BalanceViewModel[] = [
  { code: 'USD', name: 'Dólar estadounidense', amount: '1000.00', isZero: false },
  { code: 'EUR', name: 'Euro', amount: '0.00', isZero: true },
  { code: 'ARS', name: 'Peso argentino', amount: '0.00', isZero: true },
];

const DEPOSIT: Deposit = {
  transactionId: '550e8400-e29b-41d4-a716-446655440001',
  currency: 'USD',
  amount: '100.00',
  status: 'COMPLETED',
  createdAt: '2026-12-12T16:30:00.000Z',
  replayed: false,
};

const lost = () => new OperationError('NETWORK_ERROR', DEPOSIT_ERROR_MESSAGES.NETWORK_ERROR);
const invalid = () => new OperationError('INVALID_AMOUNT', DEPOSIT_ERROR_MESSAGES.INVALID_AMOUNT);

type User = ReturnType<typeof userEvent.setup>;

function renderForm(onRefreshBalances = vi.fn()) {
  render(
    <MemoryRouter>
      <DepositForm balances={BALANCES} onRefreshBalances={onRefreshBalances} />
    </MemoryRouter>,
  );
  return { onRefreshBalances };
}

async function typeAmount(user: User, amount: string) {
  const input = screen.getByLabelText('Monto a depositar');
  await user.clear(input);
  await user.type(input, amount);
}

/** Escribe el monto, toca "Depositar" y confirma en el diálogo. */
async function deposit(user: User, amount: string) {
  await typeAmount(user, amount);
  await user.click(screen.getByRole('button', { name: 'Depositar' }));
  const dialog = screen.getByRole('dialog', { name: '¿Confirmás el depósito?' });
  await user.click(within(dialog).getByRole('button', { name: 'Depositar' }));
}

const keys = () => vi.mocked(createDeposit).mock.calls.map(([request]) => request.idempotencyKey);

describe('DepositForm', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('aclara que es simulado y muestra el saldo actual de la moneda elegida', async () => {
    const user = userEvent.setup();
    renderForm();
    expect(screen.getByText(/Es un depósito simulado/)).toBeInTheDocument();
    expect(screen.getByText(/Saldo actual: .*1\.000,00/)).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText('Moneda'), 'EUR');
    expect(screen.getByText(/Saldo actual: .*0,00/)).toBeInTheDocument();
  });

  it('un monto inválido muestra el error, no abre la confirmación y NO llama al backend', async () => {
    const user = userEvent.setup();
    renderForm();
    await typeAmount(user, '0');
    await user.click(screen.getByRole('button', { name: 'Depositar' }));

    expect(screen.getByText('El monto tiene que ser mayor a cero.')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(createDeposit).not.toHaveBeenCalled();
  });

  it('pide confirmación con el monto y la moneda; cancelar no deposita', async () => {
    const user = userEvent.setup();
    renderForm();
    await typeAmount(user, '250,5');
    await user.click(screen.getByRole('button', { name: 'Depositar' }));

    const dialog = screen.getByRole('dialog', { name: '¿Confirmás el depósito?' });
    expect(dialog).toHaveTextContent(/Vas a depositar .*250,50 en tu saldo en USD\./);
    await user.click(within(dialog).getByRole('button', { name: 'Cancelar' }));
    expect(createDeposit).not.toHaveBeenCalled();
  });

  it('al confirmar envía el monto con punto y 2 decimales y una clave UUID, y muestra el éxito', async () => {
    const user = userEvent.setup();
    vi.mocked(createDeposit).mockResolvedValueOnce(DEPOSIT);
    const { onRefreshBalances } = renderForm();
    await deposit(user, '100');

    const status = await screen.findByRole('status');
    expect(status).toHaveTextContent('Depósito realizado');
    expect(status).toHaveTextContent(/Depositaste .*100,00\./);
    expect(status).toHaveTextContent('Operación 550e8400');
    const [request] = vi.mocked(createDeposit).mock.calls[0];
    expect(request).toMatchObject({ currency: 'USD', amount: '100.00' });
    expect(request.idempotencyKey).toMatch(/^[0-9a-f-]{36}$/);
    // El reintento del backend no trae balance: siempre se vuelven a pedir los saldos
    expect(onRefreshBalances).toHaveBeenCalledOnce();
    expect(screen.getByLabelText('Monto a depositar')).toHaveValue('');
  });

  it('si el backend no mandó el id de la operación, igual muestra el éxito sin esa línea rota', async () => {
    const user = userEvent.setup();
    vi.mocked(createDeposit).mockResolvedValueOnce({ ...DEPOSIT, transactionId: '' });
    renderForm();
    await deposit(user, '100');

    const status = await screen.findByRole('status');
    expect(status).toHaveTextContent('Depósito realizado');
    expect(status).not.toHaveTextContent('Operación');
  });

  it('cada depósito nuevo usa una clave nueva', async () => {
    const user = userEvent.setup();
    vi.mocked(createDeposit).mockResolvedValue(DEPOSIT);
    renderForm();
    await deposit(user, '100');
    await screen.findByRole('status');
    await deposit(user, '100');
    await screen.findByRole('status');

    const [first, second] = keys();
    expect(second).not.toBe(first);
  });

  it('un error inesperado muestra un mensaje genérico en vez de romperse', async () => {
    const user = userEvent.setup();
    vi.mocked(createDeposit).mockRejectedValueOnce(new Error('boom'));
    renderForm();
    await deposit(user, '100');
    expect(await screen.findByRole('alert')).toHaveTextContent(DEPOSIT_ERROR_MESSAGES.UNKNOWN);
  });
});

describe('DepositForm · respuesta desconocida (evita acreditar dos veces)', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('bloquea moneda y monto: solo queda "Reintentar depósito", con aviso y link a movimientos', async () => {
    const user = userEvent.setup();
    vi.mocked(createDeposit).mockRejectedValueOnce(lost());
    const { onRefreshBalances } = renderForm();
    await deposit(user, '100');

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('No sabemos si el depósito se realizó');
    expect(alert).toHaveTextContent(DEPOSIT_ERROR_MESSAGES.NETWORK_ERROR);
    expect(within(alert).getByRole('link', { name: 'Ver mis movimientos' })).toHaveAttribute(
      'href',
      '/transactions',
    );
    expect(screen.getByLabelText('Moneda')).toBeDisabled();
    expect(screen.getByLabelText('Monto a depositar')).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Reintentar depósito' })).toBeEnabled();
    expect(
      screen.getByText('Los datos quedan bloqueados hasta saber si el depósito se realizó.'),
    ).toBeInTheDocument();
    expect(onRefreshBalances).toHaveBeenCalledOnce();
  });

  it('"Reintentar depósito" usa LA MISMA clave sin reabrir la confirmación, y al confirmarse se desbloquea', async () => {
    const user = userEvent.setup();
    vi.mocked(createDeposit)
      .mockRejectedValueOnce(lost())
      .mockResolvedValueOnce({ ...DEPOSIT, replayed: true });
    renderForm();
    await deposit(user, '100');
    await screen.findByRole('alert');

    await user.click(screen.getByRole('button', { name: 'Reintentar depósito' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(await screen.findByRole('status')).toHaveTextContent('Depósito realizado');

    const [first, retry] = keys();
    expect(retry).toBe(first);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Monto a depositar')).toBeEnabled();
  });

  it('si el reintento dice que NO se hizo, se desbloquea pero sigue pidiendo revisar los movimientos', async () => {
    const user = userEvent.setup();
    vi.mocked(createDeposit).mockRejectedValueOnce(lost()).mockRejectedValueOnce(invalid());
    renderForm();
    await deposit(user, '100');
    await screen.findByRole('alert');
    await user.click(screen.getByRole('button', { name: 'Reintentar depósito' }));

    const title = await screen.findByText(/No se realizó el depósito/);
    const box = title.closest('[role="alert"]') as HTMLElement;
    expect(box).toHaveTextContent(DEPOSIT_ERROR_MESSAGES.INVALID_AMOUNT);
    expect(box).toHaveTextContent(
      'Como antes no tuvimos respuesta, revisá tus movimientos antes de depositar de nuevo.',
    );
    expect(within(box).getByRole('link', { name: 'Ver mis movimientos' })).toBeInTheDocument();
    expect(screen.getByLabelText('Monto a depositar')).toBeEnabled();
  });

  it('un error definitivo sin respuesta perdida previa no muestra el aviso de movimientos', async () => {
    const user = userEvent.setup();
    vi.mocked(createDeposit).mockRejectedValueOnce(invalid());
    renderForm();
    await deposit(user, '100');

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('No pudimos realizar el depósito');
    expect(within(alert).queryByRole('link')).not.toBeInTheDocument();
  });
});

describe('DepositForm · mínimo y máximo por moneda', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('muestra los límites de la moneda elegida y cambian con la moneda', async () => {
    const user = userEvent.setup();
    renderForm();
    expect(screen.getByText(/Mínimo: .*2,00 · Máximo: .*5\.000,00/)).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText('Moneda'), 'ARS');
    expect(screen.getByText(/Mínimo: .*1\.500,00 · Máximo: .*8\.000\.000,00/)).toBeInTheDocument();
  });

  it('menos del mínimo: no marca error mientras se escribe, sí al tocar Depositar, y NO llama al backend', async () => {
    const user = userEvent.setup();
    renderForm();
    await typeAmount(user, '1');
    expect(screen.queryByText(/El mínimo para depositar/)).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Depositar' }));
    expect(screen.getByText(/El mínimo para depositar USD es .*2,00\./)).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(createDeposit).not.toHaveBeenCalled();
  });

  it('más del máximo: avisa al instante, mientras se escribe', async () => {
    const user = userEvent.setup();
    renderForm();
    await typeAmount(user, '6000');
    expect(screen.getByText(/El máximo para depositar USD es .*5\.000,00\./)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Depositar' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(createDeposit).not.toHaveBeenCalled();
  });

  it('acepta exactamente el mínimo y el máximo', async () => {
    const user = userEvent.setup();
    vi.mocked(createDeposit).mockResolvedValue(DEPOSIT);
    renderForm();

    await deposit(user, '2');
    await deposit(user, '5000');
    expect(vi.mocked(createDeposit).mock.calls.map(([request]) => request.amount)).toEqual([
      '2.00',
      '5000.00',
    ]);
  });

  it('en ARS acepta el mínimo de $ 1.500', async () => {
    const user = userEvent.setup();
    vi.mocked(createDeposit).mockResolvedValue(DEPOSIT);
    renderForm();
    await user.selectOptions(screen.getByLabelText('Moneda'), 'ARS');
    await deposit(user, '1500');
    expect(createDeposit).toHaveBeenCalledWith(
      expect.objectContaining({ currency: 'ARS', amount: '1500.00' }),
    );
  });
});
