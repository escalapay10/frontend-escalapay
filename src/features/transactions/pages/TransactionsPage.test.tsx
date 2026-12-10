import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Paginated, Transaction } from '../../../types';
import { TRANSACTION_ERROR_MESSAGES, TransactionError } from '../transactionError';
import { getTransactions } from '../transactions.api';
import TransactionsPage from './TransactionsPage';

// Se mockea solo la llamada a la API: el hook useTransactions y la página corren de verdad.
vi.mock('../transactions.api');

function makeTransaction(id: string, overrides: Partial<Transaction> = {}): Transaction {
  return {
    id,
    type: 'DEPOSIT',
    status: 'COMPLETED',
    createdAt: '2026-12-08T15:00:00.000Z',
    sourceCurrency: null,
    sourceAmount: null,
    targetCurrency: 'USD',
    targetAmount: '1000.00',
    feeAmount: '0.00',
    exchangeRate: null,
    provider: null,
    ...overrides,
  };
}

/** Una respuesta del backend con `count` movimientos en la página, de `total` en total. */
function response(count: number, total: number, page = 1): Paginated<Transaction> {
  return {
    items: Array.from({ length: count }, (_, index) => makeTransaction(`tx-${page}-${index}`)),
    page,
    limit: 10,
    total,
  };
}

/** Los argumentos con los que se llamó a la API la última vez (sin la señal de cancelación). */
function lastQuery() {
  const calls = vi.mocked(getTransactions).mock.calls;
  return calls[calls.length - 1][0];
}

describe('TransactionsPage', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('mientras carga muestra un indicador accesible y ningún movimiento', () => {
    vi.mocked(getTransactions).mockReturnValue(new Promise(() => {}));
    render(<TransactionsPage />);

    expect(screen.getByRole('status', { name: 'Cargando movimientos' })).toBeInTheDocument();
    expect(screen.queryByRole('listitem')).not.toBeInTheDocument();
  });

  it('muestra la lista, la cantidad total y la paginación', async () => {
    vi.mocked(getTransactions).mockResolvedValue(response(10, 25));
    render(<TransactionsPage />);

    expect(await screen.findAllByRole('listitem')).toHaveLength(10);
    expect(screen.getByText('25 movimientos')).toBeInTheDocument();
    expect(screen.getByText('Página 1 de 3')).toBeInTheDocument();
    // la primera página pide page 1 y el límite de la pantalla
    expect(lastQuery()).toMatchObject({ page: 1, limit: 10 });
  });

  it('con un solo movimiento lo dice en singular y no muestra paginación', async () => {
    vi.mocked(getTransactions).mockResolvedValue(response(1, 1));
    render(<TransactionsPage />);

    expect(await screen.findByText('1 movimiento')).toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Paginación' })).not.toBeInTheDocument();
  });

  it('si falla muestra el mensaje y permite reintentar', async () => {
    const user = userEvent.setup();
    vi.mocked(getTransactions).mockRejectedValueOnce(
      new TransactionError('NETWORK_ERROR', TRANSACTION_ERROR_MESSAGES.NETWORK_ERROR),
    );
    vi.mocked(getTransactions).mockResolvedValue(response(3, 3));
    render(<TransactionsPage />);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      TRANSACTION_ERROR_MESSAGES.NETWORK_ERROR,
    );
    await user.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(await screen.findAllByRole('listitem')).toHaveLength(3);
    expect(getTransactions).toHaveBeenCalledTimes(2);
  });

  it('sin movimientos y sin filtros lo explica', async () => {
    vi.mocked(getTransactions).mockResolvedValue(response(0, 0));
    render(<TransactionsPage />);

    expect(await screen.findByText('Todavía no tenés movimientos.')).toBeInTheDocument();
  });

  it('sin resultados con filtros lo distingue de "no tenés movimientos"', async () => {
    const user = userEvent.setup();
    vi.mocked(getTransactions).mockResolvedValueOnce(response(10, 25));
    vi.mocked(getTransactions).mockResolvedValue(response(0, 0));
    render(<TransactionsPage />);
    await screen.findAllByRole('listitem');

    await user.selectOptions(screen.getByLabelText('Tipo'), 'WITHDRAWAL');

    expect(
      await screen.findByText('No hay movimientos que coincidan con esos filtros.'),
    ).toBeInTheDocument();
  });

  it('"Siguiente" pide la página 2', async () => {
    const user = userEvent.setup();
    vi.mocked(getTransactions).mockResolvedValueOnce(response(10, 25));
    vi.mocked(getTransactions).mockResolvedValue(response(10, 25, 2));
    render(<TransactionsPage />);
    await screen.findByText('Página 1 de 3');

    await user.click(screen.getByRole('button', { name: 'Siguiente' }));

    expect(await screen.findByText('Página 2 de 3')).toBeInTheDocument();
    expect(lastQuery()).toMatchObject({ page: 2 });
  });

  it('mientras llega la página nueva no se muestra la anterior', async () => {
    const user = userEvent.setup();
    vi.mocked(getTransactions).mockResolvedValueOnce(response(10, 25));
    vi.mocked(getTransactions).mockReturnValue(new Promise(() => {}));
    render(<TransactionsPage />);
    await screen.findByText('Página 1 de 3');

    await user.click(screen.getByRole('button', { name: 'Siguiente' }));

    expect(screen.getByRole('status', { name: 'Cargando movimientos' })).toBeInTheDocument();
    expect(screen.queryByRole('listitem')).not.toBeInTheDocument();
  });

  it('cambiar un filtro estando en la página 2 vuelve a la página 1', async () => {
    const user = userEvent.setup();
    vi.mocked(getTransactions).mockResolvedValueOnce(response(10, 25));
    vi.mocked(getTransactions).mockResolvedValueOnce(response(10, 25, 2));
    vi.mocked(getTransactions).mockResolvedValue(response(4, 4));
    render(<TransactionsPage />);
    await screen.findByText('Página 1 de 3');
    await user.click(screen.getByRole('button', { name: 'Siguiente' }));
    await screen.findByText('Página 2 de 3');

    await user.selectOptions(screen.getByLabelText('Tipo'), 'WITHDRAWAL');

    expect(await screen.findByText('4 movimientos')).toBeInTheDocument();
    expect(lastQuery()).toMatchObject({ type: 'WITHDRAWAL', page: 1 });
  });

  it('"Limpiar filtros" quita los filtros y los deja sin enviar', async () => {
    const user = userEvent.setup();
    vi.mocked(getTransactions).mockResolvedValue(response(10, 25));
    render(<TransactionsPage />);
    await screen.findAllByRole('listitem');
    expect(screen.queryByRole('button', { name: 'Limpiar filtros' })).not.toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText('Moneda'), 'ARS');
    expect(lastQuery()).toMatchObject({ currency: 'ARS' });

    await user.click(await screen.findByRole('button', { name: 'Limpiar filtros' }));
    expect(lastQuery()).toMatchObject({ currency: undefined, type: undefined, page: 1 });
    expect(screen.queryByRole('button', { name: 'Limpiar filtros' })).not.toBeInTheDocument();
  });

  it('con "desde" posterior a "hasta" avisa en el campo y no muestra resultados', async () => {
    vi.mocked(getTransactions).mockResolvedValue(response(10, 25));
    render(<TransactionsPage />);
    await screen.findAllByRole('listitem');

    fireEvent.change(screen.getByLabelText('Desde'), { target: { value: '2026-12-10' } });
    fireEvent.change(screen.getByLabelText('Hasta'), { target: { value: '2026-12-01' } });

    expect(
      screen.getByText('La fecha "hasta" no puede ser anterior a "desde".'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Lista de movimientos' })).not.toBeInTheDocument();
    // al backend no se le manda un rango imposible
    expect(lastQuery()).toMatchObject({ from: undefined, to: undefined });
  });
});
