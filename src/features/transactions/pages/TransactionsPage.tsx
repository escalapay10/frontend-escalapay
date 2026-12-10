import { useState } from 'react';
import { ErrorMessage } from '../../../components/ui/ErrorMessage';
import { Spinner } from '../../../components/ui/Spinner';
import { Pagination } from '../components/Pagination';
import { TransactionFilters } from '../components/TransactionFilters';
import { TransactionItem } from '../components/TransactionItem';
import {
  EMPTY_FILTERS,
  hasActiveFilters,
  isRangeInvalid,
  toTransactionsQuery,
  totalPages,
} from '../transactionFilters';
import type { TransactionFilterValues } from '../transactionFilters';
import { useTransactions } from '../useTransactions';

// Movimientos (FE-5): lista de GET /api/transactions con filtros y paginación.
// La página solo guarda lo que eligió el usuario (filtros y página); los pedidos los hace
// useTransactions y los textos los arman transactionFormat y los componentes.
// Sin padding propio: AppLayout ya le pone márgenes al contenido de cada página.

export default function TransactionsPage() {
  const [filters, setFilters] = useState<TransactionFilterValues>(EMPTY_FILTERS);
  const [page, setPage] = useState(1);

  // Con un rango de fechas imposible no se piden resultados (el backend respondería 400):
  // el aviso ya se ve en el campo "Hasta". Se pide sin fechas solo para no hacer un pedido inválido.
  const rangeInvalid = isRangeInvalid(filters);
  const query = toTransactionsQuery(
    rangeInvalid ? { ...filters, from: '', to: '' } : filters,
    page,
  );
  const { state, reload } = useTransactions(query);

  // Cambiar un filtro achica (o cambia) los resultados: se vuelve a la página 1, porque la
  // página en la que estabas puede ya no existir.
  function handleFiltersChange(next: TransactionFilterValues) {
    setFilters(next);
    setPage(1);
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold text-ink">Movimientos</h1>
        <p className="text-sm text-muted">El historial de tu cuenta, del más nuevo al más viejo</p>
      </header>

      <TransactionFilters values={filters} onChange={handleFiltersChange} />

      {!rangeInvalid && (
        <section aria-label="Lista de movimientos" className="space-y-4">
          {state.status === 'loading' && (
            <div className="flex items-center gap-3 text-sm text-muted">
              <Spinner className="h-5 w-5 text-brand-600" label="Cargando movimientos" />
              Cargando tus movimientos…
            </div>
          )}

          {state.status === 'error' && (
            <ErrorMessage title="No pudimos cargar tus movimientos" onRetry={reload}>
              {state.message}
            </ErrorMessage>
          )}

          {state.status === 'success' && state.data.items.length === 0 && (
            <p className="text-sm text-muted">
              {hasActiveFilters(filters)
                ? 'No hay movimientos que coincidan con esos filtros.'
                : 'Todavía no tenés movimientos.'}
            </p>
          )}

          {state.status === 'success' && state.data.items.length > 0 && (
            <>
              <p className="text-sm text-muted">
                {state.data.total} {state.data.total === 1 ? 'movimiento' : 'movimientos'}
              </p>
              <ul className="space-y-3">
                {state.data.items.map((transaction) => (
                  <TransactionItem key={transaction.id} transaction={transaction} />
                ))}
              </ul>
              <Pagination
                page={page}
                totalPages={totalPages(state.data.total, state.data.limit)}
                onPageChange={setPage}
              />
            </>
          )}
        </section>
      )}
    </div>
  );
}
