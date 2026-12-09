import { ErrorMessage } from '../../../components/ui/ErrorMessage';
import { useBalances } from '../../wallet/useBalances';
import { WithdrawalForm } from '../components/WithdrawalForm';

// Operaciones (FE-4, Sprint 2). Por ahora: retiro de dinero. Depósito y compra de divisas se
// suman cuando el backend cierre sus contratos. Sin padding propio: AppLayout ya lo pone.

export default function OperationsPage() {
  const { state, reload } = useBalances();
  const balances = state.status === 'success' ? state.data.balances : undefined;

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold text-ink">Operaciones</h1>
        <p className="text-sm text-muted">Mové tu dinero de forma simple y segura.</p>
      </header>

      {state.status === 'error' && (
        <ErrorMessage title="No pudimos cargar tus saldos" onRetry={reload}>
          {state.message}
        </ErrorMessage>
      )}

      <WithdrawalForm balances={balances} onRefreshBalances={reload} />
    </div>
  );
}
