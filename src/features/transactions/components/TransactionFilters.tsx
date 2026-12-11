import type { MouseEvent } from 'react';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import type { Currency, TransactionType } from '../../../types';
import { EMPTY_FILTERS, hasActiveFilters, isRangeInvalid } from '../transactionFilters';
import type { TransactionFilterValues } from '../transactionFilters';
import { transactionTypeLabel } from '../transactionFormat';
import { SegmentedControl } from './SegmentedControl';

interface TransactionFiltersProps {
  values: TransactionFilterValues;
  /** Se llama con TODOS los valores actualizados (no solo el campo que cambió). */
  onChange: (values: TransactionFilterValues) => void;
}

const TYPES: ReadonlyArray<TransactionType> = ['DEPOSIT', 'BUY', 'WITHDRAWAL'];
const CURRENCIES: ReadonlyArray<Currency> = ['USD', 'EUR', 'ARS'];

// "" significa "sin filtro": es el valor que ya usa transactionFilters (EMPTY_FILTERS) y que
// toTransactionsQuery convierte en "no mandar ese parámetro".
const TYPE_OPTIONS: ReadonlyArray<{ value: TransactionFilterValues['type']; label: string }> = [
  { value: '', label: 'Todos' },
  ...TYPES.map((type) => ({ value: type, label: transactionTypeLabel(type) })),
];

const CURRENCY_OPTIONS: ReadonlyArray<{
  value: TransactionFilterValues['currency'];
  label: string;
}> = [
  { value: '', label: 'Todas' },
  ...CURRENCIES.map((currency) => ({ value: currency, label: currency })),
];

/**
 * En Chrome de escritorio, hacer clic en el texto de un campo de fecha solo selecciona el día,
 * mes o año; el calendario se abría únicamente con el icono. showPicker() lo abre con un clic en
 * cualquier parte del campo. El `?.` evita un error en navegadores que no tienen esa función.
 * En el celular el navegador ya abre su selector al tocar el campo.
 */
function openDatePicker(event: MouseEvent<HTMLInputElement>) {
  event.currentTarget.showPicker?.();
}

/**
 * Formulario de filtros de Movimientos. No guarda nada: los valores viven en la página
 * (componente "controlado"), así la página sabe siempre qué filtros están activos.
 */
export function TransactionFilters({ values, onChange }: TransactionFiltersProps) {
  const hasFilters = hasActiveFilters(values);

  return (
    <form
      aria-label="Filtros de movimientos"
      // Los filtros se aplican al cambiar cada campo: no hay botón "Buscar", así que Enter no envía nada.
      onSubmit={(event) => event.preventDefault()}
      className="space-y-3 rounded-xl border border-line bg-card p-4"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <SegmentedControl
          label="Tipo de operación"
          options={TYPE_OPTIONS}
          value={values.type}
          onChange={(type) => onChange({ ...values, type })}
        />

        <SegmentedControl
          label="Moneda"
          options={CURRENCY_OPTIONS}
          value={values.currency}
          onChange={(currency) => onChange({ ...values, currency })}
        />

        <Input
          type="date"
          label="Desde"
          value={values.from}
          onClick={openDatePicker}
          onChange={(event) => onChange({ ...values, from: event.target.value })}
        />

        <Input
          type="date"
          label="Hasta"
          value={values.to}
          onClick={openDatePicker}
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
