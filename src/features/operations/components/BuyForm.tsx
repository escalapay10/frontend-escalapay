import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../../../components/ui/Button';
import { ErrorMessage } from '../../../components/ui/ErrorMessage';
import { Input } from '../../../components/ui/Input';
import { Select } from '../../../components/ui/Select';
import { formatDate, formatMoney } from '../../../lib/format';
import { toCents } from '../../../lib/money';
import type { Buy, Currency, Money, QuoteResponse } from '../../../types';
import type { BalanceViewModel } from '../../wallet/balances.viewmodel';
import { parseAmountInput } from '../amount';
import { confirmBuy } from '../buys.api';
import { CURRENCY_OPTIONS } from '../currencies';
import { newIdempotencyKey } from '../idempotency';
import {
  BUY_ERROR_MESSAGES,
  isOutcomeUnknown,
  OperationError,
  QUOTE_ERROR_MESSAGES,
} from '../operationError';
import { QUOTE_MINIMUM } from '../quoteLimits';
import { createQuote } from '../quotes.api';
import { useQuoteCountdown } from '../useQuoteCountdown';
import { QuoteSummary } from './QuoteSummary';

/** Cotización vigente en pantalla + su clave de idempotencia (UNA por cotización). */
interface ActiveQuote {
  quote: QuoteResponse;
  idempotencyKey: string;
  /** Momento (reloj local) en que llegó la respuesta: desde acá corre la cuenta regresiva */
  receivedAt: number;
}

export interface BuyFormProps {
  /** Saldos para mostrar el disponible y validar; undefined mientras cargan */
  balances?: BalanceViewModel[];
  /** Pide recargar los saldos (después de comprar, o si no sabemos si la compra se hizo) */
  onRefreshBalances: () => void;
}

/** id fijo del campo de monto: para llevarle el foco si tiene error al cotizar */
const AMOUNT_ID = 'compra-monto';

type AmountCheck = { ok: true; amount: Money } | { ok: false; message: string };

/**
 * Valida el monto ANTES de pedir la cotización, para avisar sin esperar al backend:
 * formato, mínimo de la moneda (contrato del cotizador) y saldo disponible.
 * El backend vuelve a validar todo: esto es solo para avisar antes.
 */
function checkAmount(text: string, currency: Currency, balances?: BalanceViewModel[]): AmountCheck {
  const parsed = parseAmountInput(text);
  if (!parsed.ok) return parsed;

  const cents = toCents(parsed.amount) ?? 0n;
  const minimum = QUOTE_MINIMUM[currency];
  if (cents < (toCents(minimum) ?? 0n)) {
    return {
      ok: false,
      message: `El mínimo para cambiar ${currency} es ${formatMoney(minimum, currency)}.`,
    };
  }

  const available = balances?.find((balance) => balance.code === currency);
  if (available && cents > (toCents(available.amount) ?? 0n)) {
    return {
      ok: false,
      message: `Supera tu saldo disponible (${formatMoney(available.amount, currency)}).`,
    };
  }
  return parsed;
}

/**
 * Compra de divisas en dos pasos:
 * 1. Cotizar (POST /api/quotes): no mueve dinero; muestra tasa, comisión y total, vigente 60 s.
 * 2. Confirmar (POST /api/transactions con { quoteId, idempotencyKey }): ejecuta la compra.
 *
 * Validación en vivo: el error del monto aparece al salir del campo (no mientras se escribe
 * el primer número) y, una vez visible, se actualiza con cada tecla y se va apenas queda bien.
 */
export function BuyForm({ balances, onRefreshBalances }: BuyFormProps) {
  const [source, setSource] = useState<Currency>('USD');
  const [target, setTarget] = useState<Currency>('EUR');
  const [amountText, setAmountText] = useState('');
  const [amountTouched, setAmountTouched] = useState(false);
  const [submitAttempted, setSubmitAttempted] = useState(false);

  const [active, setActive] = useState<ActiveQuote | null>(null);
  const [isQuoting, setIsQuoting] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);
  const [outcomeUnknown, setOutcomeUnknown] = useState(false);
  const [checkMovements, setCheckMovements] = useState(false);
  const [error, setError] = useState<{
    title: string;
    message: string;
    retry?: () => void;
    movementsLink?: boolean;
  } | null>(null);
  const [done, setDone] = useState<Buy | null>(null);

  const summaryHeadingRef = useRef<HTMLHeadingElement>(null);
  const focusSummary = useRef(false);

  const countdown = useQuoteCountdown(active?.quote ?? null, active?.receivedAt ?? null);
  const amountCheck = checkAmount(amountText, source, balances);
  const showAmountError = (amountTouched || submitAttempted) && !amountCheck.ok;

  // Al llegar una cotización, el foco va a su título: el lector de pantalla la anuncia y en
  // el celular (donde queda debajo del formulario) la pantalla se desplaza hasta ella.
  useEffect(() => {
    if (active && focusSummary.current) {
      focusSummary.current = false;
      summaryHeadingRef.current?.focus();
    }
  }, [active]);

  const available = balances?.find((balance) => balance.code === source);
  const sourceHint = [
    available ? `Disponible: ${formatMoney(available.amount, source)}` : 'Cargando tu saldo…',
    `Mínimo: ${formatMoney(QUOTE_MINIMUM[source], source)}`,
  ].join(' · ');

  /** Cualquier cambio en los datos invalida la cotización: hay que cotizar de nuevo. */
  function discardQuote() {
    setActive(null);
    setOutcomeUnknown(false);
    setError(null);
    setDone(null);
  }

  function changeSource(next: Currency) {
    // No se puede cotizar una moneda contra sí misma: si coincide, se intercambian
    if (next === target) setTarget(source);
    setSource(next);
    discardQuote();
  }

  function changeTarget(next: Currency) {
    if (next === source) setSource(target);
    setTarget(next);
    discardQuote();
  }

  function swapCurrencies() {
    setSource(target);
    setTarget(source);
    discardQuote();
  }

  async function requestQuote() {
    setSubmitAttempted(true);
    if (!amountCheck.ok) {
      document.getElementById(AMOUNT_ID)?.focus(); // el foco va al campo con error
      return;
    }
    setIsQuoting(true);
    setError(null);
    setDone(null);
    try {
      const quote = await createQuote({
        sourceCurrency: source,
        targetCurrency: target,
        amount: amountCheck.amount,
        mode: 'SEND',
      });
      focusSummary.current = true;
      setOutcomeUnknown(false);
      setCheckMovements(false);
      // Una clave por cotización: si se toca dos veces "Confirmar" o se reintenta, es la misma
      setActive({ quote, idempotencyKey: newIdempotencyKey(), receivedAt: Date.now() });
    } catch (failure) {
      setActive(null);
      setError({
        title: 'No pudimos cotizar',
        message: failure instanceof OperationError ? failure.message : QUOTE_ERROR_MESSAGES.UNKNOWN,
        retry: () => void requestQuote(),
      });
    } finally {
      setIsQuoting(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // outcomeUnknown: hoy el fieldset y el botón ya lo impiden, pero la función se protege sola
    // por si mañana cambia la pantalla (no se puede cotizar otra compra sin saber si la anterior se hizo)
    if (isQuoting || isConfirming || outcomeUnknown) return;
    void requestQuote();
  }

  async function handleConfirm() {
    if (!active || isConfirming) return;
    setIsConfirming(true);
    setError(null);
    try {
      const buy = await confirmBuy({
        quoteId: active.quote.quoteId,
        idempotencyKey: active.idempotencyKey,
      });
      setDone(buy);
      setActive(null);
      setOutcomeUnknown(false);
      setCheckMovements(false);
      setAmountText('');
      setAmountTouched(false);
      setSubmitAttempted(false);
      onRefreshBalances();
    } catch (failure) {
      const message =
        failure instanceof OperationError ? failure.message : BUY_ERROR_MESSAGES.UNKNOWN;
      if (isOutcomeUnknown(failure)) {
        // No sabemos si se compró: se CONSERVAN la cotización y la clave para reintentar sin
        // cobrar dos veces, y se recargan los saldos para mostrar el real.
        setOutcomeUnknown(true);
        setCheckMovements(true);
        onRefreshBalances();
        setError({ title: 'No sabemos si la compra se realizó', message, movementsLink: true });
      } else {
        // Respuesta definitiva (vencida, usada, sin saldo…): esa cotización ya no sirve
        setActive(null);
        setOutcomeUnknown(false);
        setError({
          title: 'No se realizó la compra',
          message: checkMovements
            ? `${message} Como antes no tuvimos respuesta, revisá tus movimientos antes de comprar de nuevo.`
            : message,
          movementsLink: checkMovements,
        });
      }
    } finally {
      setIsConfirming(false);
    }
  }

  const busy = isQuoting || isConfirming;

  return (
    <div className="grid items-start gap-6 lg:grid-cols-2">
      {/* min-w-0: sin esto, una columna de grid no se achica por debajo de su contenido */}
      <section
        aria-labelledby="compra-title"
        className="min-w-0 rounded-xl border border-line bg-card p-5 sm:p-6"
      >
        <h2 id="compra-title" className="text-lg font-semibold text-ink">
          Comprar divisas
        </h2>
        <p className="mt-1 text-sm text-muted">
          Indicá cuánto querés pagar y en qué moneda querés recibir.
        </p>

        <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
          {/* Deshabilitado mientras se cotiza o confirma: evita cambiar datos a mitad de camino */}
          <fieldset disabled={busy || outcomeUnknown} className="min-w-0 space-y-4">
            <div className="grid gap-3 sm:grid-cols-[minmax(0,10rem)_1fr]">
              <Select
                label="Pagás con"
                value={source}
                onChange={(event) => changeSource(event.target.value as Currency)}
              >
                {CURRENCY_OPTIONS.map((option) => (
                  <option key={option.code} value={option.code}>
                    {option.code}
                  </option>
                ))}
              </Select>
              <Input
                id={AMOUNT_ID}
                label="Monto que pagás"
                inputMode="decimal"
                autoComplete="off"
                placeholder="0,00"
                value={amountText}
                onChange={(event) => {
                  setAmountText(event.target.value);
                  discardQuote();
                }}
                onBlur={() => setAmountTouched(true)}
                error={showAmountError && !amountCheck.ok ? amountCheck.message : undefined}
                hint={showAmountError ? undefined : sourceHint}
              />
            </div>

            <div className="flex justify-center">
              <button
                type="button"
                onClick={swapCurrencies}
                aria-label="Invertir monedas"
                title="Invertir monedas"
                className="grid h-11 w-11 place-items-center rounded-lg border border-brand-200 text-brand-600 transition-colors hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 disabled:opacity-60"
              >
                <span aria-hidden="true" className="text-lg">
                  ⇅
                </span>
              </button>
            </div>

            <Select
              label="Recibís en"
              value={target}
              onChange={(event) => changeTarget(event.target.value as Currency)}
            >
              {CURRENCY_OPTIONS.map((option) => (
                <option key={option.code} value={option.code}>
                  {option.code} · {option.name}
                </option>
              ))}
            </Select>
          </fieldset>

          <Button
            type="submit"
            size="lg"
            variant={active ? 'secondary' : 'primary'}
            loading={isQuoting}
            disabled={isConfirming || outcomeUnknown}
            className="w-full"
          >
            {active ? 'Actualizar cotización' : 'Cotizar'}
          </Button>
          <p className="text-center text-xs text-muted">
            {outcomeUnknown
              ? 'Los datos quedan bloqueados hasta saber si la compra se realizó.'
              : 'Si cambiás el monto o las monedas, hay que cotizar de nuevo.'}
          </p>
        </form>
      </section>

      <div className="min-w-0 space-y-4">
        {error && (
          <ErrorMessage title={error.title} onRetry={error.retry}>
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
            className="rounded-xl border border-success/30 bg-success/5 p-5 text-sm text-success"
          >
            <p className="text-base font-semibold">Compra realizada</p>
            <p className="mt-1">
              Recibiste {formatMoney(done.targetAmount, done.targetCurrency)} y pagaste{' '}
              {formatMoney(done.sourceAmount, done.sourceCurrency)} (comisión incluida:{' '}
              {formatMoney(done.feeAmount, done.sourceCurrency)}).
            </p>
            <p className="mt-1 text-success">
              Operación {done.transactionId.slice(0, 8)} ·{' '}
              {formatDate(done.createdAt, { withTime: true })}
            </p>
          </div>
        )}

        {active ? (
          <QuoteSummary
            ref={summaryHeadingRef}
            quote={active.quote}
            secondsLeft={countdown.secondsLeft}
            totalSeconds={countdown.totalSeconds}
            isExpired={countdown.isExpired}
            outcomeUnknown={outcomeUnknown}
            isConfirming={isConfirming}
            isRequoting={isQuoting}
            onConfirm={() => void handleConfirm()}
            onRequote={() => void requestQuote()}
          />
        ) : (
          !done &&
          !error && (
            // En el celular no se muestra: el formulario ya ocupa la pantalla
            <p className="hidden rounded-xl border-2 border-dashed border-brand-200 p-8 text-center text-sm text-muted lg:block">
              Completá el monto y tocá <span className="font-semibold">Cotizar</span> para ver
              cuánto recibís, la comisión y la tasa.
            </p>
          )
        )}
      </div>
    </div>
  );
}
