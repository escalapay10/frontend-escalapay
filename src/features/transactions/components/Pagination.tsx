import { Button } from '../../../components/ui/Button';

interface PaginationProps {
  /** Página actual, desde 1. */
  page: number;
  /** Cantidad total de páginas (mínimo 1). */
  totalPages: number;
  onPageChange: (page: number) => void;
}

/** Anterior / Siguiente con "Página X de Y". Con una sola página no se muestra nada. */
export function Pagination({ page, totalPages, onPageChange }: PaginationProps) {
  if (totalPages <= 1) return null;

  return (
    <nav aria-label="Paginación" className="flex items-center justify-between gap-4">
      <Button variant="secondary" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
        Anterior
      </Button>

      <p className="text-sm text-muted" aria-live="polite">
        Página {page} de {totalPages}
      </p>

      <Button
        variant="secondary"
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
      >
        Siguiente
      </Button>
    </nav>
  );
}
