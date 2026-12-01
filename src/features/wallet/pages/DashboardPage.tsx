import { ErrorMessage } from '../../../components/ui/ErrorMessage';
import { Spinner } from '../../../components/ui/Spinner';
import { useAuth } from '../../auth/useAuth';
import { BalanceCard } from '../components/BalanceCard';
import { ExchangeBanner } from '../components/ExchangeBanner';
import { QuickActions } from '../components/QuickActions';
import { RateCard } from '../components/RateCard';
import { RatesTable } from '../components/RatesTable';
import { TotalValueCard } from '../components/TotalValueCard';
import { useBalances } from '../useBalances';
import { useRate } from '../useRate';
import { estimateTotal } from '../walletTotal';
import type { RatesToArs } from '../walletTotal';

// Dashboard (FE-3): saldos reales de GET /api/wallet/balances y tasas reales de
// GET /api/rates. Cada bloque tiene sus propios estados de carga y error (con
// reintento): si falla una tasa, los saldos y el resto se siguen viendo.
// Sin padding propio: AppLayout ya le pone márgenes al contenido de cada página.

export default function DashboardPage() {
  const { user } = useAuth();
  const { state, reload } = useBalances();
  const { state: rateState, reload: reloadRate } = useRate('USD', 'ARS');
  const { state: eurArsState, reload: reloadEurArs } = useRate('EUR', 'ARS');
  const { state: eurUsdState, reload: reloadEurUsd } = useRate('EUR', 'USD');

  const firstName = user?.name.trim().split(/\s+/)[0];

  // Total estimado en ARS, USD y EUR: necesita los saldos y las tasas USD→ARS y EUR→ARS.
  const totalLoading =
    state.status === 'loading' ||
    rateState.status === 'loading' ||
    eurArsState.status === 'loading';
  const ratesToArs: RatesToArs = {
    USD: rateState.status === 'success' ? rateState.data.rate : undefined,
    EUR: eurArsState.status === 'success' ? eurArsState.data.rate : undefined,
  };
  const totals =
    state.status === 'success'
      ? {
          ARS: estimateTotal(state.data.balances, ratesToArs, 'ARS'),
          USD: estimateTotal(state.data.balances, ratesToArs, 'USD'),
          EUR: estimateTotal(state.data.balances, ratesToArs, 'EUR'),
        }
      : { ARS: null, USD: null, EUR: null };

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-2xl font-semibold text-ink">
          {firstName ? `¡Hola, ${firstName}!` : '¡Hola!'}
        </h1>
        <p className="text-sm text-muted">Este es el resumen de tu cuenta en Escala Pay</p>
      </header>

      <div className="grid gap-6 lg:grid-cols-3">
        <TotalValueCard totals={totals} isLoading={totalLoading} />

        <section aria-labelledby="saldos-title" className="space-y-4 lg:col-span-2">
          <h2 id="saldos-title" className="text-lg font-semibold text-ink">
            Mis saldos
          </h2>

          {state.status === 'loading' && (
            <div className="flex items-center gap-3 text-sm text-muted">
              <Spinner className="h-5 w-5 text-brand-600" label="Cargando saldos" />
              Cargando tus saldos…
            </div>
          )}

          {state.status === 'error' && (
            <ErrorMessage title="No pudimos cargar tus saldos" onRetry={reload}>
              {state.message}
            </ErrorMessage>
          )}

          {state.status === 'success' && (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                {state.data.balances.map((balance) => (
                  <BalanceCard
                    key={balance.code}
                    currency={balance.code}
                    amount={balance.amount}
                    name={balance.name}
                  />
                ))}
              </div>
              {/* Tres saldos en 0.00 no es un estado vacío: se muestran igual, con una aclaración */}
              {!state.data.hasFunds && (
                <p className="text-sm text-muted">Todavía no tenés fondos en tu billetera.</p>
              )}
            </>
          )}
        </section>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section aria-labelledby="operaciones-title" className="space-y-4">
          <h2 id="operaciones-title" className="text-lg font-semibold text-ink">
            Operaciones rápidas
          </h2>
          <QuickActions />
        </section>

        <section aria-labelledby="tasa-title" className="space-y-4">
          <h2 id="tasa-title" className="text-lg font-semibold text-ink">
            Tasas de cambio
          </h2>

          {rateState.status === 'loading' && (
            <div className="flex items-center gap-3 text-sm text-muted">
              <Spinner className="h-5 w-5 text-brand-600" label="Cargando tasa de cambio" />
              Cargando la tasa de cambio…
            </div>
          )}

          {rateState.status === 'error' && (
            <ErrorMessage title="No pudimos cargar la tasa de cambio" onRetry={reloadRate}>
              {rateState.message}
            </ErrorMessage>
          )}

          {rateState.status === 'success' && <RateCard {...rateState.data} />}

          <RatesTable
            rows={[
              { from: 'EUR', to: 'ARS', state: eurArsState, onRetry: reloadEurArs },
              { from: 'EUR', to: 'USD', state: eurUsdState, onRetry: reloadEurUsd },
            ]}
          />
        </section>
      </div>

      <ExchangeBanner />
    </div>
  );
}
