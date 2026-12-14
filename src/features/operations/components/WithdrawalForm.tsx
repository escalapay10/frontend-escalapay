import { useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../../../components/ui/Button';
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog';
import { ErrorMessage } from '../../../components/ui/ErrorMessage';
import { Input } from '../../../components/ui/Input';
import { Select } from '../../../components/ui/Select';
import { formatDate, formatMoney } from '../../../lib/format';
import type { Currency, Money, Withdrawal } from '../../../types';
import type { BalanceViewModel } from '../../wallet/balances.viewmodel';
import { parseAmountInput } from '../amount';
import { CURRENCY_OPTIONS } from '../currencies';
import { newIdempotencyKey } from '../idempotency';
import { isOutcomeUnknown, OPERATION_ERROR_MESSAGES, OperationError } from '../operationError';
import { createWithdrawal } from '../withdrawals.api';

/** Último intento del que no tenemos respuesta: su clave se reutiliza si se reintenta igual. */
interface PendingAttempt {
  key: string;
  currency: Currency;
  amount: Money;
}

export interface WithdrawalFormProps {
  /** Saldos para mostrar el disponible; undefined mientras cargan */
  balances?: BalanceViewModel[];
  /**
   * Pide a la pantalla que vuelva a cargar los saldos. Se llama cuando el retiro se realizó y
   * también cuando NO sabemos si se realizó (respuesta perdida), para que el saldo mostrado
   * sea el real.
   */
  onRefreshBalances: () => void;
}

export function WithdrawalForm({ balances, onRefreshBalances }: WithdrawalFormProps) {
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
  /** No sabemos si el último retiro se hizo: se bloquean los datos y solo se puede reintentar */
  const [outcomeUnknown, setOutcomeUnknown] = useState(false);
  /** Hubo una respuesta perdida: aunque después llegue un "no", se pide revisar los movimientos */
  const [checkMovements, setCheckMovements] = useState(false);
  const [done, setDone] = useState<Withdrawal | null>(null);
  const pendingAttempt = useRef<PendingAttempt | null>(null);

  const available = balances?.find((balance) => balance.code === currency);
  const availableHint = available
    ? `Saldo disponible: ${formatMoney(available.amount, currency)}`
    : 'Cargando tu saldo…';

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;
    // Con la respuesta perdida, el botón reintenta el MISMO retiro (misma clave): no se
    // vuelve a abrir la confirmación porque ya se confirmó y los datos no pueden cambiar
    if (outcomeUnknown && pendingAttempt.current) {
      void send(pendingAttempt.current.amount);
      return;
    }
    setDone(null);
    setError(null);

    const result = parseAmountInput(amountText);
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
    // moneda o monto es un retiro nuevo: clave nueva (si no, el backend respondería 409).
    const previous = pendingAttempt.current;
    const key =
      previous && previous.currency === currency && previous.amount === amount
        ? previous.key
        : newIdempotencyKey();
    pendingAttempt.current = { key, currency, amount };

    try {
      const withdrawal = await createWithdrawal({ currency, amount, idempotencyKey: key });
      pendingAttempt.current = null;
      setOutcomeUnknown(false);
      setCheckMovements(false);
      setDone(withdrawal);
      setAmountText('');
      onRefreshBalances();
    } catch (failure) {
      const message =
        failure instanceof OperationError ? failure.message : OPERATION_ERROR_MESSAGES.UNKNOWN;
      if (isOutcomeUnknown(failure)) {
        // No sabemos si se ejecutó: se conserva la clave (para reintentar sin duplicar), se
        // bloquean los datos y se vuelven a pedir los saldos para mostrar el real.
        setOutcomeUnknown(true);
        setCheckMovements(true);
        onRefreshBalances();
        setError({ title: 'No sabemos si el retiro se realizó', message, movementsLink: true });
      } else {
        pendingAttempt.current = null; // respuesta definitiva: el próximo intento usa clave nueva
        setOutcomeUnknown(false);
        setError(
          checkMovements
            ? {
                title: 'No se realizó el retiro',
                message: `${message} Como antes no tuvimos respuesta, revisá tus movimientos antes de retirar de nuevo.`,
                movementsLink: true,
              }
            : { title: 'No pudimos realizar el retiro', message },
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section
      aria-labelledby="retiro-title"
      className="rounded-xl border border-line bg-card p-5 sm:p-6"
    >
      <h2 id="retiro-title" className="text-lg font-semibold text-ink">
        Retirar dinero
      </h2>
      <p className="mt-1 text-sm text-muted">
        Elegí la moneda y el monto que querés retirar de tu saldo.
      </p>

      <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4 sm:max-w-md">
        {/* Un fieldset deshabilitado bloquea todos los campos mientras se envía (evita doble envío) */}
        <fieldset disabled={isSubmitting || outcomeUnknown} className="min-w-0 space-y-4">
          <Select
            label="Moneda"
            value={currency}
            onChange={(event) => {
              setCurrency(event.target.value as Currency);
              setDone(null);
              setError(null);
            }}
            hint={availableHint}
          >
            {CURRENCY_OPTIONS.map((option) => (
              <option key={option.code} value={option.code}>
                {option.code} · {option.name}
              </option>
            ))}
          </Select>

          <Input
            label="Monto a retirar"
            inputMode="decimal"
            autoComplete="off"
            placeholder="0,00"
            value={amountText}
            onChange={(event) => {
              setAmountText(event.target.value);
              setAmountError(undefined);
            }}
            error={amountError}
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
            <p className="font-medium">Retiro realizado</p>
            <p className="mt-1">Retiraste {formatMoney(done.totalDebited, done.currency)}.</p>
            <p className="mt-1 text-success">
              Operación {done.transactionId.slice(0, 8)} ·{' '}
              {formatDate(done.createdAt, { withTime: true })}
            </p>
          </div>
        )}

        <Button type="submit" size="lg" loading={isSubmitting} className="w-full sm:w-auto">
          {outcomeUnknown ? 'Reintentar retiro' : 'Retirar'}
        </Button>
        {outcomeUnknown && (
          <p className="text-xs text-muted">
            Los datos quedan bloqueados hasta saber si el retiro se realizó.
          </p>
        )}
      </form>

      <ConfirmDialog
        open={toConfirm !== null}
        title="¿Confirmás el retiro?"
        description={
          toConfirm
            ? `Vas a retirar ${formatMoney(toConfirm, currency)} de tu saldo en ${currency}.`
            : undefined
        }
        confirmLabel="Retirar"
        onConfirm={handleConfirm}
        onCancel={() => setToConfirm(null)}
      />
    </section>
  );
}
