import { Link, useSearchParams } from 'react-router-dom';
import { ErrorMessage } from '../../../components/ui/ErrorMessage';
import { useBalances } from '../../wallet/useBalances';
import { BuyForm } from '../components/BuyForm';
import { DepositForm } from '../components/DepositForm';
import { WithdrawalForm } from '../components/WithdrawalForm';
import { OPERATION_TABS, tabFromParam } from '../operationTabs';

// Operaciones (FE-4, Sprint 2). Sin padding propio: AppLayout ya lo pone.
//
// Cada operación tiene su propia dirección (?tab=depositar, ?tab=comprar, ?tab=retirar): al recargar se queda
// en la misma, el botón "Atrás" del navegador vuelve a la anterior y el dashboard puede llevar
// directo a cada una. Orden acordado: el recorrido del dinero (entra → se transforma → sale).

export default function OperationsPage() {
  const [searchParams] = useSearchParams();
  const activeTab = tabFromParam(searchParams.get('tab'));
  const { state, reload } = useBalances();
  const balances = state.status === 'success' ? state.data.balances : undefined;

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold text-ink">Operaciones</h1>
        <p className="text-sm text-muted">Mové tu dinero de forma simple y segura.</p>
      </header>

      {/* Son links (cambian la dirección), por eso nav + aria-current y no role="tab" */}
      <nav
        aria-label="Tipo de operación"
        // Grilla que se acomoda: las 3 pestañas en una fila; con letra grande pasan a otra fila en
        // vez de salirse de la pantalla
        className="grid grid-cols-[repeat(auto-fit,minmax(5.5rem,1fr))] gap-1 rounded-xl border border-line bg-card p-1 sm:max-w-md"
      >
        {OPERATION_TABS.map((tab) => {
          const isActive = tab.id === activeTab;
          return (
            <Link
              key={tab.id}
              to={`?tab=${tab.id}`}
              aria-current={isActive ? 'page' : undefined}
              className={`flex min-h-11 items-center justify-center rounded-lg px-2 text-center text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${
                isActive ? 'bg-brand-600 text-white' : 'text-muted hover:bg-brand-50 hover:text-ink'
              }`}
            >
              {tab.label}
            </Link>
          );
        })}
      </nav>

      {state.status === 'error' && (
        <ErrorMessage title="No pudimos cargar tus saldos" onRetry={reload}>
          {state.message}
        </ErrorMessage>
      )}

      {activeTab === 'depositar' && <DepositForm balances={balances} onRefreshBalances={reload} />}
      {activeTab === 'comprar' && <BuyForm balances={balances} onRefreshBalances={reload} />}
      {activeTab === 'retirar' && <WithdrawalForm balances={balances} onRefreshBalances={reload} />}
    </div>
  );
}
