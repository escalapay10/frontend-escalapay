import { useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../../../components/ui/Button';
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog';
import { ErrorMessage } from '../../../components/ui/ErrorMessage';
import { Input } from '../../../components/ui/Input';
import { Select } from '../../../components/ui/Select';
import { formatDate, formatMoney } from '../../../lib/format';
import { toCents } from '../../../lib/money';
import type { Currency, Deposit, Money } from '../../../types';
import type { BalanceViewModel } from '../../wallet/balances.viewmodel';
import { parseAmountInput } from '../amount';
import { CURRENCY_OPTIONS } from '../currencies';
import { DEPOSIT_LIMITS } from '../depositLimits';
import { newIdempotencyKey } from '../idempotency';
import { createDeposit } from '../deposits.api';
import { DEPOSIT_ERROR_MESSAGES, isOutcomeUnknown, OperationError } from '../operationError';

type AmountCheck = { ok: true; amount: Money } | { ok: false; message: string };

/**
 * Valida el monto ANTES de depositar, para avisar sin esperar al backend: formato, mínimo y
 * máximo de la moneda. El backend vuelve a validar todo: esto es solo para avisar antes.
 */
function checkAmount(text: string, currency: Currency): AmountCheck {
  const parsed = parseAmountInput(text);
  if (!parsed.ok) return parsed;

  const cents = toCents(parsed.amount) ?? 0n;
  const { min, max } = DEPOSIT_LIMITS[currency];
  if (cents < (toCents(min) ?? 0n)) {
    return {
      ok: false,
      message: `El mínimo para depositar ${currency} es ${formatMoney(min, currency)}.`,
    };
  }
  if (cents > (toCents(max) ?? 0n)) {
    return {
      ok: false,
      message: `El máximo para depositar ${currency} es ${formatMoney(max, currency)}.`,
    };
  }
  return parsed;
}

/**
 * Error que ya es seguro mientras se escribe: pasarse del máximo no se arregla escribiendo más,
 * así que se avisa al instante. El mínimo no: "1" puede estar por convertirse en "10".
 */
function instantAmountError(text: string, currency: Currency): string | undefined {
  const parsed = parseAmountInput(text);
  if (!parsed.ok) return undefined;
  const { max } = DEPOSIT_LIMITS[currency];
  return (toCents(parsed.amount) ?? 0n) > (toCents(max) ?? 0n)
    ? `El máximo para depositar ${currency} es ${formatMoney(max, currency)}.`
    : undefined;
}

/** Último intento del que no tenemos respuesta: su clave se reutiliza si se reintenta igual. */
interface PendingAttempt {
  key: string;
  currency: Currency;
  amount: Money;
}

export interface DepositFormProps {
  /** Saldos para mostrar el saldo actual; undefined mientras cargan */
  balances?: BalanceViewModel[];
  /**
   * Pide a la pantalla que vuelva a cargar los saldos. Se llama cuando el depósito se realizó
   * (el reintento con la misma clave NO trae `balance`, por eso no se usa ese campo) y también
   * cuando NO sabemos si se realizó (respuesta perdida), para que el saldo mostrado sea el real.
   */
  onRefreshBalances: () => void;
}

/**
 * Depósito (simulado: no hay pasarela de pago, el backend acredita el saldo). Mismo patrón que
 * el retiro: confirmación antes de mover dinero, clave de idempotencia y, si se pierde la
 * respuesta, bloqueo de los datos hasta saber si se acreditó.
 */
export function DepositForm({ balances, onRefreshBalances }: DepositFormProps) {
  const [currency, setCurrency] = useState<Currency>('USD');
  const [amountText, setAmountText] = useState('');
  const [amountError, setAmountError] = useState<string>();
  const [toConfirm, setToConfirm] = useState<Money | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<{
    title: string;
    message: string;
    movementsLink?: boolean;
  } | null>(null);
  /** No sabemos si el último depósito se hizo: se bloquean los datos y solo se puede reintentar */
  const [outcomeUnknown, setOutcomeUnknown] = useState(false);
  /** Hubo una respuesta perdida: aunque después llegue un "no", se pide revisar los movimientos */
  const [checkMovements, setCheckMovements] = useState(false);
  const [done, setDone] = useState<Deposit | null>(null);
  const pendingAttempt = useRef<PendingAttempt | null>(null);

  const current = balances?.find((balance) => balance.code === currency);
  const currentHint = current
    ? `Saldo actual: ${formatMoney(current.amount, currency)}`
    : 'Cargando tu saldo…';
  const limits = DEPOSIT_LIMITS[currency];
  const limitsHint = `Mínimo: ${formatMoney(limits.min, currency)} · Máximo: ${formatMoney(limits.max, currency)}`;
  const shownAmountError = amountError ?? instantAmountError(amountText, currency);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;
    // Con la respuesta perdida, el botón reintenta el MISMO depósito (misma clave): no se
    // vuelve a abrir la confirmación porque ya se confirmó y los datos no pueden cambiar
    if (outcomeUnknown && pendingAttempt.current) {
      void send(pendingAttempt.current.amount);
      return;
    }
    setDone(null);
    setError(null);

    const result = checkAmount(amountText, currency);
    if (!result.ok) {
      setAmountError(result.message);
      return;
    }
    setAmountError(undefined);
    setToConfirm(result.amount); // abre la confirmación: con dinero siempre se confirma
  }

  function handleConfirm() {
    if (!toConfirm) return;
    const amount = toConfirm;
    setToConfirm(null);
    void send(amount);
  }

  async function send(amount: Money) {
    setIsSubmitting(true);
    setError(null);

    // Misma solicitud que un intento sin respuesta: se conserva la clave. Cualquier cambio de
    // moneda o monto es un depósito nuevo: clave nueva (si no, el backend respondería 409).
    const previous = pendingAttempt.current;
    const key =
      previous && previous.currency === currency && previous.amount === amount
        ? previous.key
        : newIdempotencyKey();
    pendingAttempt.current = { key, currency, amount };

    try {
      const deposit = await createDeposit({ currency, amount, idempotencyKey: key });
      pendingAttempt.current = null;
      setOutcomeUnknown(false);
      setCheckMovements(false);
      setDone(deposit);
      setAmountText('');
      onRefreshBalances();
    } catch (failure) {
      const message =
        failure instanceof OperationError ? failure.message : DEPOSIT_ERROR_MESSAGES.UNKNOWN;
      if (isOutcomeUnknown(failure)) {
        // No sabemos si se ejecutó: se conserva la clave (para reintentar sin duplicar), se
        // bloquean los datos y se vuelven a pedir los saldos para mostrar el real.
        setOutcomeUnknown(true);
        setCheckMovements(true);
        onRefreshBalances();
        setError({ title: 'No sabemos si el depósito se realizó', message, movementsLink: true });
      } else {
        pendingAttempt.current = null; // respuesta definitiva: el próximo intento usa clave nueva
        setOutcomeUnknown(false);
        setError(
          checkMovements
            ? {
                title: 'No se realizó el depósito',
                message: `${message} Como antes no tuvimos respuesta, revisá tus movimientos antes de depositar de nuevo.`,
                movementsLink: true,
              }
            : { title: 'No pudimos realizar el depósito', message },
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section
      aria-labelledby="deposito-title"
      className="rounded-xl border border-line bg-card p-5 sm:p-6"
    >
      <h2 id="deposito-title" className="text-lg font-semibold text-ink">
        Depositar dinero
      </h2>
      <p className="mt-1 text-sm text-muted">
        Elegí la moneda y el monto que querés sumar a tu saldo. Es un depósito simulado: no se usa
        ninguna tarjeta ni cuenta bancaria.
      </p>

      <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4 sm:max-w-md">
        {/* Un fieldset deshabilitado bloquea todos los campos mientras se envía (evita doble envío) */}
        <fieldset disabled={isSubmitting || outcomeUnknown} className="min-w-0 space-y-4">
          <Select
            label="Moneda"
            value={currency}
            onChange={(event) => {
              setCurrency(event.target.value as Currency);
              setAmountError(undefined); // los límites cambian con la moneda
              setDone(null);
              setError(null);
            }}
            hint={currentHint}
          >
            {CURRENCY_OPTIONS.map((option) => (
              <option key={option.code} value={option.code}>
                {option.code} · {option.name}
              </option>
            ))}
          </Select>

          <Input
            label="Monto a depositar"
            inputMode="decimal"
            autoComplete="off"
            placeholder="0,00"
            value={amountText}
            onChange={(event) => {
              setAmountText(event.target.value);
              setAmountError(undefined);
            }}
            error={shownAmountError}
            hint={limitsHint}
          />
        </fieldset>

        {error && (
          <ErrorMessage title={error.title}>
            {error.message}
            {error.movementsLink && (
              <>
                {' '}
                <Link to="/transactions" className="font-semibold underline">
                  Ver mis movimientos
                </Link>
              </>
            )}
          </ErrorMessage>
        )}

        {done && (
          <div
            role="status"
            className="rounded-lg border border-success/30 bg-success/5 p-4 text-sm text-success"
          >
            <p className="font-medium">Depósito realizado</p>
            <p className="mt-1">Depositaste {formatMoney(done.amount, done.currency)}.</p>
            <p className="mt-1 text-success">
              {done.transactionId && `Operación ${done.transactionId.slice(0, 8)} · `}
              {formatDate(done.createdAt, { withTime: true })}
            </p>
          </div>
        )}

        <Button type="submit" size="lg" loading={isSubmitting} className="w-full sm:w-auto">
          {outcomeUnknown ? 'Reintentar depósito' : 'Depositar'}
        </Button>
        {outcomeUnknown && (
          <p className="text-xs text-muted">
            Los datos quedan bloqueados hasta saber si el depósito se realizó.
          </p>
        )}
      </form>

      <ConfirmDialog
        open={toConfirm !== null}
        title="¿Confirmás el depósito?"
        description={
          toConfirm
            ? `Vas a depositar ${formatMoney(toConfirm, currency)} en tu saldo en ${currency}.`
            : undefined
        }
        confirmLabel="Depositar"
        onConfirm={handleConfirm}
        onCancel={() => setToConfirm(null)}
      />
    </section>
  );
}
