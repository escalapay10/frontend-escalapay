import { ErrorMessage } from '../../../components/ui/ErrorMessage';
import { Spinner } from '../../../components/ui/Spinner';
import { useAuth } from '../../auth/useAuth';
import { BalanceCard } from '../components/BalanceCard';
import { QuickActions } from '../components/QuickActions';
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
  const { state: usdArsState, reload: reloadUsdArs } = useRate('USD', 'ARS');
  const { state: eurArsState } = useRate('EUR', 'ARS'); // solo para el total
  const { state: usdEurState, reload: reloadUsdEur } = useRate('USD', 'EUR');

  // Si el backend mandara un usuario sin nombre, se saluda sin nombre en vez de romperse
  const firstName = user?.name?.trim().split(/\s+/)[0] || undefined;

  // Total estimado en ARS, USD y EUR: necesita los saldos y las tasas USD→ARS y EUR→ARS.
  const totalLoading =
    state.status === 'loading' ||
    usdArsState.status === 'loading' ||
    eurArsState.status === 'loading';
  const ratesToArs: RatesToArs = {
    USD: usdArsState.status === 'success' ? usdArsState.data.rate : undefined,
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

      {/* Orden pedido para el celular (y el mismo en la compu): primero los saldos, después
          lo que se hace con ellos, y al final la referencia (total estimado y tasas). El orden del
          HTML es el que se ve, así el teclado y el lector de pantalla siguen el mismo recorrido. */}
      <section aria-labelledby="saldos-title" className="min-w-0 space-y-4">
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
            {/* auto-fit con 13rem como mínimo: si no entran tres tarjetas, la tercera baja de fila en
                vez de achicarse (a 768 px el monto quedaba cortado al medio) */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-[repeat(auto-fit,minmax(13rem,1fr))]">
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

      <section aria-labelledby="operaciones-title" className="min-w-0 space-y-4">
        <h2 id="operaciones-title" className="text-lg font-semibold text-ink">
          Operaciones rápidas
        </h2>
        <QuickActions />
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <TotalValueCard totals={totals} isLoading={totalLoading} />

        <section aria-labelledby="tasa-title" className="min-w-0 space-y-4">
          <h2 id="tasa-title" className="text-lg font-semibold text-ink">
            Tasas de cambio
          </h2>

          <RatesTable
            rows={[
              { from: 'USD', to: 'ARS', state: usdArsState, onRetry: reloadUsdArs },
              { from: 'USD', to: 'EUR', state: usdEurState, onRetry: reloadUsdEur },
            ]}
          />
        </section>
      </div>
    </div>
  );
}
