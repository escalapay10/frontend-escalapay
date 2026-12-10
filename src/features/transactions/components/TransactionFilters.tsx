import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { Select } from '../../../components/ui/Select';
import type { Currency, TransactionType } from '../../../types';
import { EMPTY_FILTERS, isRangeInvalid } from '../transactionFilters';
import type { TransactionFilterValues } from '../transactionFilters';
import { transactionTypeLabel } from '../transactionFormat';

interface TransactionFiltersProps {
  values: TransactionFilterValues;
  /** Se llama con TODOS los valores actualizados (no solo el campo que cambió). */
  onChange: (values: TransactionFilterValues) => void;
}

const TYPES: ReadonlyArray<TransactionType> = ['DEPOSIT', 'BUY', 'WITHDRAWAL'];
const CURRENCIES: ReadonlyArray<Currency> = ['USD', 'EUR', 'ARS'];

/**
 * Formulario de filtros de Movimientos. No guarda nada: los valores viven en la página
 * (componente "controlado"), así la página sabe siempre qué filtros están activos.
 */
export function TransactionFilters({ values, onChange }: TransactionFiltersProps) {
  const hasFilters =
    values.type !== '' || values.currency !== '' || values.from !== '' || values.to !== '';

  return (
    <form
      aria-label="Filtros de movimientos"
      // Los filtros se aplican al cambiar cada campo: no hay botón "Buscar", así que Enter no envía nada.
      onSubmit={(event) => event.preventDefault()}
      className="space-y-3"
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Select
          label="Tipo"
          value={values.type}
          onChange={(event) =>
            onChange({ ...values, type: event.target.value as TransactionFilterValues['type'] })
          }
        >
          <option value="">Todos</option>
          {TYPES.map((type) => (
            <option key={type} value={type}>
              {transactionTypeLabel(type)}
            </option>
          ))}
        </Select>

        <Select
          label="Moneda"
          value={values.currency}
          onChange={(event) =>
            onChange({
              ...values,
              currency: event.target.value as TransactionFilterValues['currency'],
            })
          }
        >
          <option value="">Todas</option>
          {CURRENCIES.map((currency) => (
            <option key={currency} value={currency}>
              {currency}
            </option>
          ))}
        </Select>

        <Input
          type="date"
          label="Desde"
          value={values.from}
          onChange={(event) => onChange({ ...values, from: event.target.value })}
        />

        <Input
          type="date"
          label="Hasta"
          value={values.to}
          error={
            isRangeInvalid(values)
              ? 'La fecha "hasta" no puede ser anterior a "desde".'
              : undefined
          }
          onChange={(event) => onChange({ ...values, to: event.target.value })}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted">
          Las fechas se filtran en horario UTC; la hora de cada movimiento se muestra en tu horario.
        </p>
        {hasFilters && (
          <Button variant="ghost" size="sm" onClick={() => onChange(EMPTY_FILTERS)}>
            Limpiar filtros
          </Button>
        )}
      </div>
    </form>
  );
}
