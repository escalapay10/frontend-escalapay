import { useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Button } from '../../../components/ui/Button';
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog';
import { ErrorMessage } from '../../../components/ui/ErrorMessage';
import { Input } from '../../../components/ui/Input';
import { Select } from '../../../components/ui/Select';
import { formatDate, formatMoney } from '../../../lib/format';
import type { Currency, Money, Withdrawal } from '../../../types';
import type { BalanceViewModel } from '../../wallet/balances.viewmodel';
import { parseAmountInput } from '../amount';
import { newIdempotencyKey } from '../idempotency';
import { isOutcomeUnknown, OPERATION_ERROR_MESSAGES, OperationError } from '../operationError';
import { createWithdrawal } from '../withdrawals.api';

const CURRENCY_OPTIONS: ReadonlyArray<{ code: Currency; name: string }> = [
  { code: 'USD', name: 'Dólar estadounidense' },
  { code: 'EUR', name: 'Euro' },
  { code: 'ARS', name: 'Peso argentino' },
];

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
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [done, setDone] = useState<Withdrawal | null>(null);
  const pendingAttempt = useRef<PendingAttempt | null>(null);

  const available = balances?.find((balance) => balance.code === currency);
  const availableHint = available
    ? `Saldo disponible: ${formatMoney(available.amount, currency)}`
    : 'Cargando tu saldo…';

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;
    setDone(null);
    setErrorMessage(null);

    const result = parseAmountInput(amountText);
    if (!result.ok) {
      setAmountError(result.message);
      return;
    }
    setAmountError(undefined);
    setToConfirm(result.amount); // abre la confirmación: con dinero siempre se confirma
  }

  async function handleConfirm() {
    if (!toConfirm) return;
    const amount = toConfirm;
    setToConfirm(null);
    setIsSubmitting(true);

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
      setDone(withdrawal);
      setAmountText('');
      onRefreshBalances();
    } catch (error) {
      if (isOutcomeUnknown(error)) {
        // No sabemos si se ejecutó: se conserva la clave (para reintentar sin duplicar) y se
        // vuelven a pedir los saldos para no mostrar uno desactualizado.
        onRefreshBalances();
      } else {
        pendingAttempt.current = null; // respuesta definitiva: el próximo intento usa clave nueva
      }
      setErrorMessage(
        error instanceof OperationError ? error.message : OPERATION_ERROR_MESSAGES.UNKNOWN,
      );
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
        <fieldset disabled={isSubmitting} className="min-w-0 space-y-4">
          <Select
            label="Moneda"
            value={currency}
            onChange={(event) => {
              setCurrency(event.target.value as Currency);
              setDone(null);
              setErrorMessage(null);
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

        {errorMessage && (
          <ErrorMessage title="No pudimos realizar el retiro">{errorMessage}</ErrorMessage>
        )}

        {done && (
          <div
            role="status"
            className="rounded-lg border border-success/30 bg-success/10 p-4 text-sm text-success"
          >
            <p className="font-medium">Retiro realizado</p>
            <p className="mt-1">Retiraste {formatMoney(done.totalDebited, done.currency)}.</p>
            <p className="mt-1 text-success/90">
              Operación {done.transactionId.slice(0, 8)} ·{' '}
              {formatDate(done.createdAt, { withTime: true })}
            </p>
          </div>
        )}

        <Button type="submit" size="lg" loading={isSubmitting} className="w-full sm:w-auto">
          Retirar
        </Button>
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
