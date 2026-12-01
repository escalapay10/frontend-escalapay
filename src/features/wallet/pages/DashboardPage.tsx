import { Link } from 'react-router-dom';
import { ErrorMessage } from '../../../components/ui/ErrorMessage';
import { Spinner } from '../../../components/ui/Spinner';
import { BalanceCard } from '../components/BalanceCard';
import { RateCard } from '../components/RateCard';
import { useBalances } from '../useBalances';
import { useRate } from '../useRate';

// Dashboard (FE-3): saldos reales de GET /api/wallet/balances y tasa real de
// GET /api/rates?from=USD&to=ARS. Cada bloque tiene sus propios estados de carga
// y error (con reintento): si falla la tasa, los saldos se siguen viendo.
// Sin padding propio: AppLayout ya le pone márgenes al contenido de cada página.

export default function DashboardPage() {
  const { state, reload } = useBalances();
  const { state: rateState, reload: reloadRate } = useRate('USD', 'ARS');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-semibold text-ink">Dashboard</h1>
        {/* Acceso rápido a operaciones (FE-4, placeholder en el Sprint 1) */}
        <Link
          to="/operations"
          className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
        >
          Nueva operación
        </Link>
      </div>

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
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {state.data.balances.map((balance) => (
              <BalanceCard key={balance.code} currency={balance.code} amount={balance.amount} />
            ))}
          </section>
          {/* Tres saldos en 0.00 no es un estado vacío: se muestran igual, con una aclaración */}
          {!state.data.hasFunds && (
            <p className="text-sm text-muted">Todavía no tenés fondos en tu billetera.</p>
          )}
        </>
      )}

      <section>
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
      </section>
    </div>
  );
}
