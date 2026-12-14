import { Button } from '../../../components/ui/Button';
import { pageNumbers, resultsRange, totalPages } from '../transactionFilters';

interface PaginationProps {
  /** Página actual, desde 1. */
  page: number;
  /** Cantidad de movimientos que hay en total (con los filtros aplicados). */
  total: number;
  /** Cuántos movimientos entran por página. */
  limit: number;
  onPageChange: (page: number) => void;
}

/**
 * Pie de la lista: "Mostrando 1-10 de 25 resultados" y los controles de página.
 * Con una sola página no se muestra nada.
 *
 * Celular: Anterior | "Página 2 de 3" | Siguiente (los números de página no entran en una pantalla
 * chica). Pantalla ancha (md): Anterior | 1 2 3 | Siguiente.
 * Los números son botones sueltos (no <li>) para no mezclarse con la lista de movimientos.
 */
export function Pagination({ page, total, limit, onPageChange }: PaginationProps) {
  const pages = totalPages(total, limit);
  if (pages <= 1) return null;

  const { from, to } = resultsRange(page, limit, total);

  return (
    <nav
      aria-label="Paginación"
      className="flex flex-col gap-3 border-t border-line px-4 py-3 md:flex-row md:items-center md:justify-between"
    >
      <p className="text-sm text-muted">
        Mostrando {from}-{to} de {total} resultados
      </p>

      <div className="flex items-center justify-between gap-2 md:justify-end">
        <Button
          variant="secondary"
          size="sm"
          className="min-h-11"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          Anterior
        </Button>

        <p className="text-sm text-muted md:hidden" aria-live="polite">
          Página {page} de {pages}
        </p>

        <div className="hidden items-center gap-1 md:flex">
          {pageNumbers(page, pages).map((item, index) =>
            item === 'gap' ? (
              <span key={`gap-${index}`} aria-hidden="true" className="px-1 text-muted">
                …
              </span>
            ) : (
              <button
                key={item}
                type="button"
                aria-label={`Ir a la página ${item}`}
                aria-current={item === page ? 'page' : undefined}
                onClick={() => onPageChange(item)}
                className={`h-9 min-w-9 rounded-md px-2 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 ${
                  item === page
                    ? 'bg-brand-600 font-semibold text-white'
                    : 'text-ink hover:bg-surface'
                }`}
              >
                {item}
              </button>
            ),
          )}
        </div>

        <Button
          variant="secondary"
          size="sm"
          className="min-h-11"
          disabled={page >= pages}
          onClick={() => onPageChange(page + 1)}
        >
          Siguiente
        </Button>
      </div>
    </nav>
  );
}
