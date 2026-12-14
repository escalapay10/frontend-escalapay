import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Buy, QuoteResponse } from '../../../types';
import type { BalanceViewModel } from '../../wallet/balances.viewmodel';
import { confirmBuy } from '../buys.api';
import { BUY_ERROR_MESSAGES, OperationError, QUOTE_ERROR_MESSAGES } from '../operationError';
import { createQuote } from '../quotes.api';
import { BuyForm } from './BuyForm';

vi.mock('../quotes.api');
vi.mock('../buys.api');

const BALANCES: BalanceViewModel[] = [
  { code: 'USD', name: 'Dólar estadounidense', amount: '1000.00', isZero: false },
  { code: 'EUR', name: 'Euro', amount: '0.00', isZero: true },
  { code: 'ARS', name: 'Peso argentino', amount: '0.00', isZero: true },
];

const QUOTE: QuoteResponse = {
  quoteId: '550e8400-e29b-41d4-a716-446655440000',
  mode: 'SEND',
  sourceCurrency: 'USD',
  targetCurrency: 'EUR',
  sourceAmount: '100.00',
  feePercentage: 1,
  feeAmount: '1.00',
  amountToConvert: '99.00',
  exchangeRate: 0.92,
  targetAmount: '91.08',
  provider: 'frankfurter',
  createdAt: '2026-12-10T12:00:00.000Z',
  expiresAt: '2026-12-10T12:01:00.000Z',
};

const BUY: Buy = {
  transactionId: '550e8400-e29b-41d4-a716-446655440009',
  type: 'BUY',
  sourceCurrency: 'USD',
  sourceAmount: '100.00',
  targetCurrency: 'EUR',
  targetAmount: '91.08',
  feeAmount: '1.00',
  exchangeRate: '0.92',
  status: 'COMPLETED',
  createdAt: '2026-12-10T12:00:30.000Z',
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const buyError = (code: keyof typeof BUY_ERROR_MESSAGES) =>
  new OperationError(code, BUY_ERROR_MESSAGES[code]);

type User = ReturnType<typeof userEvent.setup>;

function renderForm(onRefreshBalances = vi.fn()) {
  render(
    <MemoryRouter>
      <BuyForm balances={BALANCES} onRefreshBalances={onRefreshBalances} />
    </MemoryRouter>,
  );
  return { onRefreshBalances };
}

async function quote(user: User, amount = '100') {
  const input = screen.getByLabelText('Monto que pagás');
  await user.clear(input);
  await user.type(input, amount);
  await user.click(screen.getByRole('button', { name: 'Cotizar' }));
  return screen.findByRole('region', { name: 'Tu cotización' });
}

describe('BuyForm · validación en vivo', () => {
  beforeEach(() => vi.resetAllMocks());

  it('no muestra el error mientras se escribe por primera vez, sí al salir del campo', async () => {
    const user = userEvent.setup();
    renderForm();
    const input = screen.getByLabelText('Monto que pagás');

    await user.type(input, '3');
    expect(screen.queryByText(/El mínimo para cambiar USD/)).not.toBeInTheDocument();

    await user.tab(); // sale del campo
    expect(screen.getByText('El mínimo para cambiar USD es US$ 5,00.')).toBeInTheDocument();
    expect(input).toHaveAttribute('aria-invalid', 'true');
  });

  it('una vez visible, el error se va apenas el monto queda bien (sin volver a enviar)', async () => {
    const user = userEvent.setup();
    renderForm();
    const input = screen.getByLabelText('Monto que pagás');

    await user.type(input, '3');
    await user.tab();
    await user.type(input, '0'); // 30
    expect(screen.queryByText(/El mínimo para cambiar USD/)).not.toBeInTheDocument();
    expect(input).toHaveAttribute('aria-invalid', 'false');
  });

  it('avisa si el monto supera el saldo disponible, sin llamar al backend', async () => {
    const user = userEvent.setup();
    renderForm();
    await user.type(screen.getByLabelText('Monto que pagás'), '1500');
    await user.click(screen.getByRole('button', { name: 'Cotizar' }));

    expect(screen.getByText(/Supera tu saldo disponible/)).toBeInTheDocument();
    expect(createQuote).not.toHaveBeenCalled();
  });

  it('al cotizar con error, el foco va al campo del monto', async () => {
    const user = userEvent.setup();
    renderForm();
    await user.click(screen.getByRole('button', { name: 'Cotizar' }));

    expect(screen.getByText('Ingresá un monto.')).toBeInTheDocument();
    expect(screen.getByLabelText('Monto que pagás')).toHaveFocus();
    expect(createQuote).not.toHaveBeenCalled();
  });
});

describe('BuyForm · monedas', () => {
  beforeEach(() => vi.resetAllMocks());

  it('el botón ⇅ invierte las monedas', async () => {
    const user = userEvent.setup();
    renderForm();
    await user.click(screen.getByRole('button', { name: 'Invertir monedas' }));

    expect(screen.getByLabelText('Pagás con')).toHaveValue('EUR');
    expect(screen.getByLabelText('Recibís en')).toHaveValue('USD');
  });

  it('elegir la misma moneda en los dos lados las intercambia (nunca llega SAME_CURRENCY)', async () => {
    const user = userEvent.setup();
    renderForm();
    await user.selectOptions(screen.getByLabelText('Recibís en'), 'USD');

    expect(screen.getByLabelText('Pagás con')).toHaveValue('EUR');
    expect(screen.getByLabelText('Recibís en')).toHaveValue('USD');
  });
});

describe('BuyForm · cotizar y confirmar', () => {
  beforeEach(() => vi.resetAllMocks());

  it('envía solo lo que pide el contrato y muestra la cotización completa', async () => {
    const user = userEvent.setup();
    vi.mocked(createQuote).mockResolvedValue(QUOTE);
    renderForm();
    const summary = await quote(user, '100,00');

    expect(createQuote).toHaveBeenCalledWith({
      sourceCurrency: 'USD',
      targetCurrency: 'EUR',
      amount: '100.00',
      mode: 'SEND',
    });
    expect(within(summary).getByText(/EUR\s91,08/)).toBeInTheDocument();
    expect(within(summary).getByText(/US\$\s99,00/)).toBeInTheDocument();
    expect(within(summary).getByText('1 USD = 0,92 EUR')).toBeInTheDocument();
    expect(within(summary).getByText('Frankfurter')).toBeInTheDocument();
    expect(within(summary).getByText('1:00')).toBeInTheDocument();
    // El foco va al título de la cotización (el lector de pantalla la anuncia)
    expect(within(summary).getByRole('heading', { name: 'Tu cotización' })).toHaveFocus();
  });

  it('cambiar el monto descarta la cotización: hay que cotizar de nuevo', async () => {
    const user = userEvent.setup();
    vi.mocked(createQuote).mockResolvedValue(QUOTE);
    renderForm();
    await quote(user);

    await user.type(screen.getByLabelText('Monto que pagás'), '0');
    expect(screen.queryByRole('region', { name: 'Tu cotización' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cotizar' })).toBeInTheDocument();
  });

  it('confirma con quoteId y una clave UUID, muestra el éxito y pide recargar saldos', async () => {
    const user = userEvent.setup();
    vi.mocked(createQuote).mockResolvedValue(QUOTE);
    vi.mocked(confirmBuy).mockResolvedValue(BUY);
    const { onRefreshBalances } = renderForm();
    await quote(user);
    await user.click(screen.getByRole('button', { name: 'Confirmar compra' }));

    const request = vi.mocked(confirmBuy).mock.calls[0][0];
    expect(request.quoteId).toBe(QUOTE.quoteId);
    expect(request.idempotencyKey).toMatch(UUID);
    expect(await screen.findByRole('status')).toHaveTextContent('Compra realizada');
    expect(screen.getByRole('status')).toHaveTextContent(/Recibiste EUR\s91,08/);
    expect(onRefreshBalances).toHaveBeenCalledOnce();
    expect(screen.getByLabelText('Monto que pagás')).toHaveValue('');
  });

  it('si se pierde la respuesta, reintenta con LA MISMA clave (no cobra dos veces)', async () => {
    const user = userEvent.setup();
    vi.mocked(createQuote).mockResolvedValue(QUOTE);
    vi.mocked(confirmBuy)
      .mockRejectedValueOnce(buyError('NETWORK_ERROR'))
      .mockResolvedValueOnce(BUY);
    const { onRefreshBalances } = renderForm();
    await quote(user);

    await user.click(screen.getByRole('button', { name: 'Confirmar compra' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(BUY_ERROR_MESSAGES.NETWORK_ERROR);
    expect(onRefreshBalances).toHaveBeenCalledOnce(); // para mostrar el saldo real

    await user.click(screen.getByRole('button', { name: 'Reintentar confirmación' }));
    const [first, second] = vi.mocked(confirmBuy).mock.calls.map(([request]) => request);
    expect(second.idempotencyKey).toBe(first.idempotencyKey);
    expect(await screen.findByRole('status')).toHaveTextContent('Compra realizada');
  });

  it('una respuesta definitiva (vencida en el backend) descarta la cotización', async () => {
    const user = userEvent.setup();
    vi.mocked(createQuote).mockResolvedValue(QUOTE);
    vi.mocked(confirmBuy).mockRejectedValue(buyError('QUOTE_EXPIRED'));
    renderForm();
    await quote(user);
    await user.click(screen.getByRole('button', { name: 'Confirmar compra' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(BUY_ERROR_MESSAGES.QUOTE_EXPIRED);
    expect(screen.queryByRole('region', { name: 'Tu cotización' })).not.toBeInTheDocument();
    // Los datos cargados se conservan para cotizar de nuevo
    expect(screen.getByLabelText('Monto que pagás')).toHaveValue('100');
  });

  it('una nueva cotización usa una clave nueva', async () => {
    const user = userEvent.setup();
    vi.mocked(createQuote)
      .mockResolvedValueOnce(QUOTE)
      .mockResolvedValueOnce({ ...QUOTE, quoteId: '550e8400-e29b-41d4-a716-446655440001' });
    vi.mocked(confirmBuy)
      .mockRejectedValueOnce(buyError('INSUFFICIENT_FUNDS'))
      .mockResolvedValueOnce(BUY);
    renderForm();
    await quote(user);
    await user.click(screen.getByRole('button', { name: 'Confirmar compra' }));
    await screen.findByRole('alert');

    await quote(user);
    await user.click(screen.getByRole('button', { name: 'Confirmar compra' }));
    const [first, second] = vi.mocked(confirmBuy).mock.calls.map(([request]) => request);
    expect(second.idempotencyKey).not.toBe(first.idempotencyKey);
  });
});

describe('BuyForm · errores de la cotización', () => {
  beforeEach(() => vi.resetAllMocks());

  it('sin proveedores de tasas muestra el texto acordado y conserva los datos', async () => {
    const user = userEvent.setup();
    vi.mocked(createQuote).mockRejectedValue(
      new OperationError('FX_PROVIDERS_UNAVAILABLE', QUOTE_ERROR_MESSAGES.FX_PROVIDERS_UNAVAILABLE),
    );
    renderForm();
    await user.type(screen.getByLabelText('Monto que pagás'), '100');
    await user.click(screen.getByRole('button', { name: 'Cotizar' }));

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('No pudimos obtener una tasa de cambio confiable');
    expect(alert).toHaveTextContent('Tu saldo no fue modificado');
    expect(screen.getByLabelText('Monto que pagás')).toHaveValue('100');
    expect(within(alert).getByRole('button', { name: 'Reintentar' })).toBeInTheDocument();
  });
});

describe('BuyForm · vencimiento', () => {
  afterEach(() => vi.useRealTimers());

  it('a los 60 s desaparece "Confirmar compra" y aparece "Cotizar de nuevo"', async () => {
    vi.resetAllMocks();
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    vi.mocked(createQuote).mockResolvedValue(QUOTE);
    renderForm();
    const summary = await quote(user);

    act(() => vi.advanceTimersByTime(30_000));
    expect(within(summary).getByText(/0:(29|30)/)).toBeInTheDocument();

    act(() => vi.advanceTimersByTime(31_000));
    expect(within(summary).getByText('Vencida')).toBeInTheDocument();
    expect(within(summary).getByText(/La cotización venció/)).toBeInTheDocument();
    expect(
      within(summary).queryByRole('button', { name: 'Confirmar compra' }),
    ).not.toBeInTheDocument();

    await user.click(within(summary).getByRole('button', { name: 'Cotizar de nuevo' }));
    expect(createQuote).toHaveBeenCalledTimes(2);
  });
  it('con la respuesta perdida marca "Sin confirmar" (ni "Vigente" ni "Vencida") aunque pasen los 60 s', async () => {
    vi.resetAllMocks();
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    vi.mocked(createQuote).mockResolvedValue(QUOTE);
    vi.mocked(confirmBuy).mockRejectedValue(buyError('NETWORK_ERROR'));
    renderForm();
    const summary = await quote(user);
    await user.click(within(summary).getByRole('button', { name: 'Confirmar compra' }));
    await screen.findByText(BUY_ERROR_MESSAGES.NETWORK_ERROR);

    act(() => vi.advanceTimersByTime(61_000));
    expect(within(summary).getByText('Sin confirmar')).toBeInTheDocument();
    expect(within(summary).queryByText('Vigente')).not.toBeInTheDocument();
    expect(within(summary).queryByText('Vencida')).not.toBeInTheDocument();
    expect(within(summary).getByText('Recibís')).toBeInTheDocument();
    // Se puede reintentar: el backend reconoce la clave antes de mirar el vencimiento
    expect(within(summary).getByRole('button', { name: 'Reintentar confirmación' })).toBeEnabled();
  });
});

describe('BuyForm · respuesta desconocida (evita el cobro doble)', () => {
  beforeEach(() => vi.resetAllMocks());

  async function loseResponse(user: User) {
    vi.mocked(createQuote).mockResolvedValue(QUOTE);
    renderForm();
    await quote(user);
    await user.click(screen.getByRole('button', { name: 'Confirmar compra' }));
    return screen.findByRole('alert');
  }

  it('bloquea monto, monedas, ⇅ y cotizar: solo queda "Reintentar confirmación"', async () => {
    const user = userEvent.setup();
    vi.mocked(confirmBuy).mockRejectedValueOnce(buyError('NETWORK_ERROR'));
    const alert = await loseResponse(user);

    expect(alert).toHaveTextContent('No sabemos si la compra se realizó');
    expect(within(alert).getByRole('link', { name: 'Ver mis movimientos' })).toHaveAttribute(
      'href',
      '/transactions',
    );
    expect(screen.getByLabelText('Monto que pagás')).toBeDisabled();
    expect(screen.getByLabelText('Pagás con')).toBeDisabled();
    expect(screen.getByLabelText('Recibís en')).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Invertir monedas' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Actualizar cotización' })).toBeDisabled();
    expect(
      screen.getByText('Los datos quedan bloqueados hasta saber si la compra se realizó.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reintentar confirmación' })).toBeEnabled();
  });

  it('aunque se envíe el formulario por otro camino, no cotiza mientras no se sabe si la compra se hizo', async () => {
    const user = userEvent.setup();
    vi.mocked(confirmBuy).mockRejectedValueOnce(buyError('NETWORK_ERROR'));
    await loseResponse(user);
    expect(createQuote).toHaveBeenCalledOnce();

    // Envía el formulario directo, salteando el botón deshabilitado
    fireEvent.submit(screen.getByLabelText('Monto que pagás').closest('form') as HTMLFormElement);
    expect(createQuote).toHaveBeenCalledOnce();
    expect(screen.getByRole('button', { name: 'Reintentar confirmación' })).toBeEnabled();
  });

  it('si el reintento confirma la compra, se desbloquea y desaparece el aviso', async () => {
    const user = userEvent.setup();
    vi.mocked(confirmBuy)
      .mockRejectedValueOnce(buyError('NETWORK_ERROR'))
      .mockResolvedValueOnce(BUY);
    await loseResponse(user);

    await user.click(screen.getByRole('button', { name: 'Reintentar confirmación' }));
    expect(await screen.findByRole('status')).toHaveTextContent('Compra realizada');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Monto que pagás')).toBeEnabled();
  });

  it('si el reintento dice que NO se hizo, se desbloquea pero sigue pidiendo revisar los movimientos', async () => {
    const user = userEvent.setup();
    vi.mocked(confirmBuy)
      .mockRejectedValueOnce(buyError('NETWORK_ERROR'))
      .mockRejectedValueOnce(buyError('QUOTE_EXPIRED'));
    await loseResponse(user);

    await user.click(screen.getByRole('button', { name: 'Reintentar confirmación' }));
    const alert = await screen.findByText(/No se realizó la compra/);
    const box = alert.closest('[role="alert"]') as HTMLElement;
    expect(box).toHaveTextContent(BUY_ERROR_MESSAGES.QUOTE_EXPIRED);
    expect(box).toHaveTextContent(
      'Como antes no tuvimos respuesta, revisá tus movimientos antes de comprar de nuevo.',
    );
    expect(within(box).getByRole('link', { name: 'Ver mis movimientos' })).toBeInTheDocument();
    expect(screen.getByLabelText('Monto que pagás')).toBeEnabled();
  });

  it('un error definitivo sin respuesta perdida previa no muestra el aviso de movimientos', async () => {
    const user = userEvent.setup();
    vi.mocked(createQuote).mockResolvedValue(QUOTE);
    vi.mocked(confirmBuy).mockRejectedValueOnce(buyError('QUOTE_EXPIRED'));
    renderForm();
    await quote(user);
    await user.click(screen.getByRole('button', { name: 'Confirmar compra' }));

    const alert = await screen.findByRole('alert');
    expect(alert).not.toHaveTextContent('revisá tus movimientos');
    expect(within(alert).queryByRole('link')).not.toBeInTheDocument();
  });
});
